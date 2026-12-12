// Drawing the game: what the player sees, both in the editor preview and in the
// exported HTML page.
//
// One function, used twice. That is the whole trick behind "what you see when
// you press Play is what you get in the file".

import { FEET_IN_CELL, TILE_SIZE, tileAt, type Character, type Project } from './doc'
import { camera, walkFrame, type GameState, type View } from './game'
import { ART_TILE, CHARACTER_HEIGHT, characterImage, tileImage, tileVariantAt } from './art'
import { t } from './i18n'

export interface Viewport {
  /** How many tiles fit on screen. */
  cols: number
  rows: number
  /** Device pixels per world pixel: always a whole number, so pixels stay square. */
  scale: number
}

/** The smallest window the game is designed for, in tiles. */
export const MIN_VIEW_COLS = 20
export const MIN_VIEW_ROWS = 14

/**
 * Works out how much of the world fits in a window.
 *
 * The scale is the biggest whole number that still leaves a 20×14 window of
 * tiles on screen; whatever room is left over becomes extra tiles, never half
 * pixels. A tile is 16 pixels and half a pixel is a blurry pixel.
 */
export function chooseViewport(width: number, height: number): Viewport {
  const fitCols = width / (MIN_VIEW_COLS * TILE_SIZE)
  const fitRows = height / (MIN_VIEW_ROWS * TILE_SIZE)
  const scale = Math.max(1, Math.min(8, Math.floor(Math.min(fitCols, fitRows))))
  return {
    cols: Math.max(MIN_VIEW_COLS, Math.floor(width / (TILE_SIZE * scale))),
    rows: Math.max(MIN_VIEW_ROWS, Math.floor(height / (TILE_SIZE * scale))),
    scale
  }
}

export interface SceneOptions {
  /** Viewport size, in tiles. */
  cols: number
  rows: number
  /** Device pixels per world pixel. */
  scale: number
  /** Milliseconds, used to blink the little arrows. */
  now: number
}

const BACKGROUND = '#0f1116'

/** How wide the drawn scene is, in real pixels. */
export function sceneWidth(options: SceneOptions): number {
  return Math.round(options.cols * TILE_SIZE * options.scale)
}

/** How tall the drawn scene is, in real pixels. */
export function sceneHeight(options: SceneOptions): number {
  return Math.round(options.rows * TILE_SIZE * options.scale)
}

function drawGround(ctx: CanvasRenderingContext2D, project: Project, view: View): void {
  const firstCol = Math.max(0, Math.floor(view.x))
  const firstRow = Math.max(0, Math.floor(view.y))
  const lastCol = Math.min(project.map.cols - 1, Math.ceil(view.x + view.cols))
  const lastRow = Math.min(project.map.rows - 1, Math.ceil(view.y + view.rows))

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const image = tileImage(tileAt(project.map, col, row), tileVariantAt(col, row))
      ctx.drawImage(image, col * TILE_SIZE, row * TILE_SIZE)
    }
  }
}

interface Standing {
  character: Character
  x: number
  y: number
  direction: 'down' | 'up' | 'left' | 'right'
  step: number
}

function drawCharacters(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  view: View
): void {
  const standing: Standing[] = []

  for (const character of project.characters) {
    const isHero = character.id === state.heroId
    if (isHero) {
      standing.push({
        character,
        x: state.hero.x * TILE_SIZE,
        y: state.hero.y * TILE_SIZE,
        direction: state.hero.direction,
        step: walkFrame(state.hero.steps)
      })
    } else {
      standing.push({
        character,
        x: (character.x + 0.5) * TILE_SIZE,
        y: (character.y + FEET_IN_CELL) * TILE_SIZE,
        direction: 'down',
        step: 0
      })
    }
  }

  // Lower characters are drawn last, so they overlap the ones behind them.
  standing.sort((a, b) => a.y - b.y)

  for (const item of standing) {
    if (item.x < view.x * TILE_SIZE - ART_TILE || item.x > (view.x + view.cols) * TILE_SIZE) {
      continue
    }
    if (item.y < view.y * TILE_SIZE - CHARACTER_HEIGHT || item.y > (view.y + view.rows) * TILE_SIZE) {
      continue
    }
    const image = characterImage(item.character.kind, item.direction, item.step)
    ctx.drawImage(image, Math.round(item.x - ART_TILE / 2), Math.round(item.y - CHARACTER_HEIGHT))
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

/** Breaks a sentence into lines that fit, and draws them. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const words = text.split(/\s+/)
  let line = ''
  let cursor = y
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word
    if (ctx.measureText(attempt).width > maxWidth && line) {
      ctx.fillText(line, x, cursor)
      cursor += lineHeight
      line = word
    } else {
      line = attempt
    }
  }
  if (line) ctx.fillText(line, x, cursor)
}

function drawDialogue(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  width: number,
  height: number,
  now: number
): void {
  const dialogue = state.dialogue
  if (!dialogue) return

  const padding = 16
  const boxHeight = 108
  const x = padding
  const y = height - boxHeight - padding
  const boxWidth = width - padding * 2

  ctx.fillStyle = 'rgba(12, 14, 19, 0.93)'
  roundRect(ctx, x, y, boxWidth, boxHeight, 10)
  ctx.fill()
  ctx.strokeStyle = '#2b3340'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textBaseline = 'top'
  ctx.fillStyle = '#7ec8a0'
  ctx.font = 'bold 17px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  ctx.fillText(t(dialogue.speaker), x + 22, y + 18)

  ctx.fillStyle = '#e6e8ee'
  ctx.font = '17px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  wrapText(ctx, dialogue.lines[dialogue.index] ?? '', x + 22, y + 46, boxWidth - 44, 23)

  if (now % 900 < 500) {
    ctx.fillStyle = '#7ec8a0'
    ctx.beginPath()
    ctx.moveTo(x + boxWidth - 34, y + boxHeight - 24)
    ctx.lineTo(x + boxWidth - 22, y + boxHeight - 24)
    ctx.lineTo(x + boxWidth - 28, y + boxHeight - 16)
    ctx.closePath()
    ctx.fill()
  }
}

/**
 * Draws one frame of the game. The canvas is sized by the caller with
 * sceneWidth/sceneHeight; this fills it completely.
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  options: SceneOptions
): void {
  const canvas = ctx.canvas
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const view = camera(state, project, options.cols, options.rows)
  // When the world is smaller than the viewport, it sits in the middle.
  const offsetX = ((options.cols - view.cols) * TILE_SIZE) / 2
  const offsetY = ((options.rows - view.rows) * TILE_SIZE) / 2

  ctx.setTransform(options.scale, 0, 0, options.scale, 0, 0)
  ctx.save()
  ctx.translate(offsetX - view.x * TILE_SIZE, offsetY - view.y * TILE_SIZE)
  drawGround(ctx, project, view)
  drawCharacters(ctx, project, state, view)
  ctx.restore()

  drawDialogue(
    ctx,
    state,
    options.cols * TILE_SIZE,
    options.rows * TILE_SIZE,
    options.now
  )
}
