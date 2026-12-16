// A character in four steps: the list, the look, the talk, the cell.
//
// One window with four tabs, in the order somebody who has never made a game
// needs them. The fields are the card's own — the same builders — so a field
// that changes there changes here too, and nobody has to remember two layouts.

import { CHARACTERS, here, type Character, type CharacterKind, type Project } from '../../shared/doc'
import { ART_TILE, CHARACTER_HEIGHT, characterImage } from '../../shared/art'
import { t } from '../../shared/i18n'
import { characterFace, lookFields, talkFields, type PanelHandlers } from './panels'
import { closeDialog, isDialogOpen } from './dialogs'

/** How many steps the window has: the list, the look, the talk, the cell. */
const STEPS = 4

/**
 * The title of a step, one branch each so the words stay readable to whoever
 * collects the strings of the program.
 */
function stepTitle(index: number): string {
  if (index === 0) return t('Who is here')
  if (index === 1) return t('The look')
  if (index === 2) return t('What they say')
  return t('Where they stand')
}

let step = 0
let who: string | null = null
let opened: { project: Project; handlers: PanelHandlers } | null = null
/** What to draw again when the window closes: the card it was opened from. */
let afterClose: (() => void) | null = null

/** Opens the window: on the list for somebody new, on the look for somebody. */
export function openCharacterSteps(
  project: Project,
  handlers: PanelHandlers,
  id: string | null,
  redraw: () => void
): void {
  opened = { project, handlers }
  afterClose = redraw
  who = id
  step = id ? 1 : 0
  renderCharacterSteps()
}

export function closeCharacterSteps(): void {
  opened = null
  who = null
  step = 0
  const body = document.getElementById('steps-body')
  if (body) body.replaceChildren()
  closeDialog('steps-overlay')
  // The card behind the window was not redrawn while the lines were being
  // typed: it is now, while nothing has the keyboard.
  const redraw = afterClose
  afterClose = null
  if (redraw) redraw()
}

/** Points the window at the project as it is now: undo swaps the object. */
export function setCharacterStepsProject(project: Project): void {
  if (opened) opened.project = project
}

/** Draws the window again. Does nothing while the window is closed. */
export function renderCharacterSteps(): void {
  if (!opened) return
  if (!isDialogOpen('steps-overlay')) return
  const body = document.getElementById('steps-body')
  if (!body) return

  const { project, handlers } = opened
  const found = who ? here(project).characters.find((one) => one.id === who) ?? null : null
  // A character removed while the window was open takes it back to the list:
  // there is nothing to show in the steps.
  if (step > 0 && !found) step = 0

  body.replaceChildren()
  body.append(tabs(project, found))

  const panel = document.createElement('div')
  panel.className = 'steps-panel'
  if (step === 0) roster(panel, project, handlers)
  else if (found) {
    if (step === 1) {
      lookFields(panel, project, found, handlers)
      note(panel, t('A doll is drawn by the maker: nothing to import, nothing to keep in step.'))
    } else if (step === 2) {
      talkFields(panel, project, found, handlers, null)
    } else {
      where(panel, project, found, handlers)
    }
  }
  body.append(panel)

  const foot = document.createElement('div')
  foot.className = 'row end steps-foot'
  if (step > 0) {
    const back = document.createElement('button')
    back.type = 'button'
    back.className = 'ghost'
    back.textContent = t('Back')
    back.addEventListener('click', () => {
      step -= 1
      renderCharacterSteps()
    })
    foot.append(back)
  }
  if (step > 0 && step < STEPS - 1) {
    const next = document.createElement('button')
    next.type = 'button'
    next.className = 'primary'
    next.textContent = t('Next')
    next.addEventListener('click', () => {
      step += 1
      renderCharacterSteps()
    })
    foot.append(next)
  }
  if (step === STEPS - 1) {
    const done = document.createElement('button')
    done.type = 'button'
    done.className = 'primary'
    done.textContent = t('Done')
    done.addEventListener('click', closeCharacterSteps)
    foot.append(done)
  }
  body.append(foot)
}

/** The tab bar: four words, and the one you are on is lit. */
function tabs(project: Project, found: Character | null): HTMLElement {
  const bar = document.createElement('div')
  bar.className = 'steps-tabs'
  for (let index = 0; index < STEPS; index++) {
    const tab = document.createElement('button')
    tab.type = 'button'
    tab.className = 'steps-tab'
    tab.dataset.step = String(index)
    tab.textContent = stepTitle(index)
    tab.disabled = index > 0 && !found
    if (index === step) tab.classList.add('active')
    tab.addEventListener('click', () => {
      step = index
      renderCharacterSteps()
    })
    bar.append(tab)
  }
  const heading = document.createElement('span')
  heading.className = 'steps-now'
  heading.textContent = found ? nameOf(project, found) : here(project).name
  bar.append(heading)
  return bar
}

/** Step one: who is already in this scene, and a way to add one. */
function roster(panel: HTMLElement, project: Project, handlers: PanelHandlers): void {
  const list = document.createElement('div')
  list.className = 'steps-list'
  for (const character of here(project).characters) {
    const row = document.createElement('button')
    row.type = 'button'
    row.className = 'steps-row'
    row.dataset.who = character.id
    row.append(characterFace(project, character))

    const words = document.createElement('span')
    words.className = 'steps-words'
    words.textContent = nameOf(project, character)
    row.append(words)

    const cell = document.createElement('span')
    cell.className = 'steps-cell'
    cell.textContent = `${Math.floor(character.x)}, ${Math.floor(character.y)}`
    row.append(cell)

    row.addEventListener('click', () => {
      who = character.id
      handlers.pickCharacter(character.id)
      step = 1
      renderCharacterSteps()
    })
    list.append(row)
  }
  if (!here(project).characters.length) {
    note(list, t('Nobody in this scene yet.'))
  }
  panel.append(list)

  note(panel, t('Somebody new stands beside the hero, and you move them afterwards.'))

  const kinds = document.createElement('div')
  kinds.className = 'characters steps-kinds'
  const taken = Object.values(here(project).characters).some((one) => one.kind === 'hero')
  for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
    // One hero per game: the palette does not offer a second one.
    if (kind === 'hero' && taken) continue
    const node = document.createElement('button')
    node.type = 'button'
    node.className = 'character'
    node.dataset.kind = kind
    node.setAttribute('aria-label', t(CHARACTERS[kind].name))

    const canvas = document.createElement('canvas')
    canvas.width = ART_TILE
    canvas.height = CHARACTER_HEIGHT
    canvas.getContext('2d')?.drawImage(characterImage(kind, 'down', 0), 0, 0)
    node.append(canvas)

    node.addEventListener('click', () => {
      const made = handlers.createCharacter(kind)
      if (!made) return
      who = made
      step = 1
      renderCharacterSteps()
    })
    kinds.append(node)
  }
  panel.append(kinds)
}

/** Step four: where it stands, and one button to put it beside the hero. */
function where(
  panel: HTMLElement,
  project: Project,
  found: Character,
  handlers: PanelHandlers
): void {
  const line = document.createElement('div')
  line.className = 'steps-where'
  line.append(characterFace(project, found))

  const spot = document.createElement('p')
  spot.className = 'steps-spot'
  spot.dataset.field = 'Where'
  spot.textContent = t('Standing at {col}, {row} in {scene}.', {
    col: Math.floor(found.x),
    row: Math.floor(found.y),
    scene: here(project).name
  })
  line.append(spot)
  panel.append(line)

  const row = document.createElement('div')
  row.className = 'row'
  const beside = document.createElement('button')
  beside.type = 'button'
  beside.className = 'ghost'
  beside.dataset.act = 'place-beside-hero'
  beside.textContent = t('Put it beside the hero')
  beside.addEventListener('click', () => {
    handlers.placeNextToHero(found.id)
    renderCharacterSteps()
  })
  row.append(beside)
  panel.append(row)

  note(
    panel,
    t('Close this window and drag it on the map to put it anywhere else. It is already in the scene.')
  )
}

/** The name a character answers to: the sheet's, or the kind's. */
function nameOf(project: Project, character: Character): string {
  const sheet = project.assets.find((one) => one.id === character.sheetId)
  return sheet ? sheet.name : t(CHARACTERS[character.kind].name)
}

function note(container: HTMLElement, text: string): void {
  const node = document.createElement('p')
  node.className = 'muted'
  node.textContent = text
  container.append(node)
}
