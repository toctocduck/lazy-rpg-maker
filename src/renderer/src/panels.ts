// The side panels: the palette you paint with, and the little card that tells
// you what the selected character says.
//
// Everything here is plain DOM: no framework, no build magic. The palette is
// built once, the card when the selection changes.

import {
  CHARACTERS,
  MAX_LINES,
  TILES,
  type CharacterKind,
  type Project
} from '../../shared/doc'
import { ART_TILE, CHARACTER_HEIGHT, characterImage, tileImage } from '../../shared/art'
import { t } from '../../shared/i18n'
import type { Tool } from './editor'

export interface PanelHandlers {
  pickTile(index: number): void
  pickKind(kind: CharacterKind): void
  setTool(tool: Tool): void
  setLines(id: string, text: string): void
  removeSelected(): void
  newWorld(): void
  starterWorld(): void
}

function smallCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/** The grounds, four to a row, each one drawn from its own tile image. */
export function buildTiles(container: HTMLElement, handlers: PanelHandlers): void {
  container.replaceChildren()
  TILES.forEach((definition, index) => {
    const button = document.createElement('button')
    button.className = 'tile'
    button.type = 'button'
    button.dataset.index = String(index)
    button.title = t(definition.name)
    button.setAttribute('aria-label', t(definition.name))

    const canvas = smallCanvas(ART_TILE, ART_TILE)
    canvas.getContext('2d')?.drawImage(tileImage(index), 0, 0)
    button.append(canvas)

    button.addEventListener('click', () => handlers.pickTile(index))
    container.append(button)
  })
}

/** The characters you can place, three to a row. */
export function buildCharacters(container: HTMLElement, handlers: PanelHandlers): void {
  container.replaceChildren()
  const kinds = Object.keys(CHARACTERS) as CharacterKind[]
  for (const kind of kinds) {
    const button = document.createElement('button')
    button.className = 'character'
    button.type = 'button'
    button.dataset.kind = kind
    button.title = t(CHARACTERS[kind].name)
    button.setAttribute('aria-label', t(CHARACTERS[kind].name))

    const canvas = smallCanvas(ART_TILE, CHARACTER_HEIGHT)
    canvas.getContext('2d')?.drawImage(characterImage(kind, 'down', 0), 0, 0)
    button.append(canvas)

    button.addEventListener('click', () => handlers.pickKind(kind))
    container.append(button)
  }
}

/** Shows which ground and which tool are active. */
export function markTiles(container: HTMLElement, picked: number, tool: Tool): void {
  for (const button of container.querySelectorAll<HTMLButtonElement>('.tile')) {
    const index = Number(button.dataset.index)
    button.classList.toggle('active', tool !== 'character' && index === picked)
  }
}

/** Shows which character is going to be placed. */
export function markCharacters(
  container: HTMLElement,
  kind: CharacterKind,
  tool: Tool
): void {
  for (const button of container.querySelectorAll<HTMLButtonElement>('.character')) {
    button.classList.toggle('active', tool === 'character' && button.dataset.kind === kind)
  }
}

/** Shows which tool is active between Brush and Fill. */
export function markTools(container: HTMLElement, tool: Tool): void {
  for (const button of container.querySelectorAll<HTMLButtonElement>('.tool')) {
    button.classList.toggle('active', button.dataset.tool === tool)
  }
}

function sprite(kind: CharacterKind): HTMLCanvasElement {
  const canvas = smallCanvas(ART_TILE, CHARACTER_HEIGHT)
  canvas.getContext('2d')?.drawImage(characterImage(kind, 'down', 0), 0, 0)
  return canvas
}

/**
 * The card on the right. It shows the selected character, or the four lines of
 * help that replace a manual.
 *
 * The card is rebuilt only when the selection changes: rebuilding it while you
 * type would take the cursor away from the text box.
 */
export function renderCard(
  container: HTMLElement,
  project: Project,
  selectedId: string | null,
  handlers: PanelHandlers
): void {
  container.replaceChildren()
  const selected = selectedId
    ? project.characters.find((character) => character.id === selectedId)
    : undefined

  if (!selected) {
    const title = document.createElement('p')
    title.className = 'big'
    title.textContent = t('Nothing selected.')

    const tips = document.createElement('ul')
    tips.className = 'tips'
    for (const tip of [
      t('Pick a ground on the left and drag on the map.'),
      t('Pick a character and click: they already have something to say.'),
      t('Click a placed character to change their words.'),
      t('Press Play whenever you want. There is no save button: it saves itself.'),
      t('Without a mouse: arrows move the cursor, space paints, X erases.')
    ]) {
      const item = document.createElement('li')
      item.textContent = tip
      tips.append(item)
    }

    const row = document.createElement('div')
    row.className = 'row'

    const newWorld = document.createElement('button')
    newWorld.className = 'ghost small'
    newWorld.type = 'button'
    newWorld.textContent = t('Start over')
    newWorld.addEventListener('click', handlers.newWorld)

    const starter = document.createElement('button')
    starter.className = 'ghost small'
    starter.type = 'button'
    starter.textContent = t('Starter village')
    starter.addEventListener('click', handlers.starterWorld)

    row.append(newWorld, starter)
    container.append(title, tips, row)
    return
  }

  const heading = document.createElement('h3')
  heading.append(sprite(selected.kind))
  const name = document.createElement('span')
  name.textContent = t(CHARACTERS[selected.kind].name)
  heading.append(name)
  container.append(heading)

  if (selected.kind === 'hero') {
    const note = document.createElement('p')
    note.className = 'muted'
    note.textContent = t('This is the character you walk around with.')
    container.append(note)
  } else {
    const label = document.createElement('label')
    label.textContent = t('What they say')
    label.htmlFor = 'lines'

    const area = document.createElement('textarea')
    area.id = 'lines'
    area.spellcheck = false
    area.maxLength = 1200
    area.placeholder = t('One sentence per line.')
    area.value = selected.lines.join('\n')
    area.addEventListener('input', () => handlers.setLines(selected.id, area.value))

    const note = document.createElement('p')
    note.className = 'muted'
    note.textContent = t('One sentence per line, at most {max}.', { max: MAX_LINES })

    container.append(label, area, note)
  }

  const row = document.createElement('div')
  row.className = 'row'
  const remove = document.createElement('button')
  remove.className = 'danger'
  remove.type = 'button'
  remove.textContent = t('Remove from the world')
  remove.addEventListener('click', handlers.removeSelected)
  row.append(remove)
  container.append(row)
}
