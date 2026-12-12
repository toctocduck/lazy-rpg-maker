// Drawing the game: what the player sees, both in the editor preview and in the
// exported HTML page.
//
// One function, used twice. That is the whole trick behind "what you see when
// you press Play is what you get in the file".

import {
  FEET_IN_CELL,
  TILE_SIZE,
  findSheet,
  tileAt,
  type Character,
  type Direction,
  type Project
} from './doc'
import { actorViewOf, camera, transitionPaint, walkFrame, type GameState, type View } from './game'
import {
  ART_TILE,
  CHARACTER_HEIGHT,
  PORTAL_FRAMES,
  characterImage,
  portalFrame,
  portalImage,
  tileImage,
  tileVariantAt
} from './art'
import { directionRow, frameBox, shapeFor } from './assets'
import { sheetImage } from './sheets'
import { PALETTE } from './palette'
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
  /** Milliseconds, used to blink the little arrows and turn a teleport ring. */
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

/** Where a character goes on the canvas, in world pixels. */
export interface Placement {
  direction: Direction
  /** 0 still, 1 and 2 mid-step. */
  step: number
  /** Centre of the cell, in world pixels. */
  x: number
  /** The line the feet stand on, in world pixels. */
  y: number
  opacity?: number
  scale?: number
  offsetX?: number
  offsetY?: number
}

/**
 * Draws one character, with an imported sheet when it has one and with the
 * drawing that comes with the app otherwise. The pivot is the feet, so growing
 * a character makes it grow out of the floor instead of sinking into it.
 */
export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  project: Project,
  character: Character,
  place: Placement
): void {
  const sheet = character.sheetId ? findSheet(project, character.sheetId) : null
  const image = sheet ? sheetImage(sheet.id, sheet.png) : null
  const opacity = place.opacity ?? 1
  if (opacity <= 0.01) return

  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity))
  ctx.translate(
    Math.round(place.x + (place.offsetX ?? 0)),
    Math.round(place.y + (place.offsetY ?? 0))
  )
  const scale = place.scale ?? 1
  if (scale !== 1) ctx.scale(scale, scale)

  if (sheet && image) {
    const shape = shapeFor(sheet.kind)
    const row = shape.rows > 1 ? directionRow(place.direction) : 0
    const step = shape.cols > 1 ? place.step % shape.cols : 0
    const box = frameBox(shape, row, step)
    ctx.drawImage(image, box.x, box.y, box.w, box.h, -box.w / 2, -box.h, box.w, box.h)
  } else {
    const sprite = characterImage(character.kind, place.direction, place.step)
    ctx.drawImage(sprite, -ART_TILE / 2, -CHARACTER_HEIGHT)
  }
  ctx.restore()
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

/** Portals are floor pieces: drawn over the ground, under everybody. */
function drawPortals(
  ctx: CanvasRenderingContext2D,
  project: Project,
  view: View,
  now: number
): void {
  for (const portal of project.portals) {
    if (
      portal.col < view.x - 1 ||
      portal.row < view.y - 1 ||
      portal.col > view.x + view.cols + 1 ||
      portal.row > view.y + view.rows + 1
    ) {
      continue
    }
    const frame = portalFrame(portal.kind, now)
    const image = portalImage(portal.kind, frame)
    ctx.drawImage(image, portal.col * TILE_SIZE, portal.row * TILE_SIZE)
  }
}

/** How many frames a portal has, for the editor. */
export { PORTAL_FRAMES }

interface Standing {
  character: Character
  x: number
  y: number
  direction: Direction
  step: number
  opacity: number
  scale: number
  offsetX: number
  offsetY: number
  sortY: number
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
    const actor = actorViewOf(state, character.id)
    const visible = isHero ? true : actor.visible
    if (!visible) continue
    const direction = isHero
      ? state.hero.direction
      : actor.direction ?? character.direction
    const step = isHero ? walkFrame(state.hero.steps) : walkFrame(actor.walk)
    const baseX = isHero ? state.hero.x : character.x + 0.5
    const baseY = isHero ? state.hero.y : character.y + FEET_IN_CELL
    const entry: Standing = {
      character,
      x: baseX * TILE_SIZE,
      y: baseY * TILE_SIZE,
      direction,
      step,
      opacity: isHero ? 1 : actor.opacity,
      scale: isHero ? 1 : actor.scale,
      offsetX: isHero ? 0 : actor.offsetX,
      offsetY: isHero ? 0 : actor.offsetY,
      sortY: baseY * TILE_SIZE + (isHero ? 0 : actor.offsetY)
    }
    standing.push(entry)
  }

  // Lower characters are drawn last, so they overlap the ones behind them.
  standing.sort((a, b) => a.sortY - b.sortY)

  for (const item of standing) {
    if (
      item.x + item.offsetX < view.x * TILE_SIZE - ART_TILE ||
      item.x + item.offsetX > (view.x + view.cols) * TILE_SIZE + ART_TILE
    ) {
      continue
    }
    if (
      item.y + item.offsetY < view.y * TILE_SIZE - CHARACTER_HEIGHT ||
      item.y + item.offsetY > (view.y + view.rows) * TILE_SIZE + CHARACTER_HEIGHT
    ) {
      continue
    }
    drawCharacterSprite(ctx, project, item.character, {
      direction: item.direction,
      step: item.step,
      x: item.x,
      y: item.y,
      opacity: item.opacity,
      scale: item.scale,
      offsetX: item.offsetX,
      offsetY: item.offsetY
    })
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
  if (dialogue.speaker) ctx.fillText(t(dialogue.speaker), x + 22, y + 18)

  ctx.fillStyle = '#e6e8ee'
  ctx.font = '17px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  wrapText(
    ctx,
    dialogue.lines[dialogue.index] ?? '',
    x + 22,
    dialogue.speaker ? y + 46 : y + 30,
    boxWidth - 44,
    23
  )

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
 * Fades and wipes, drawn over everything and in real pixels: a curtain that only
 * covers the world would leave the bars of the letterbox untouched.
 */
function drawOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  width: number,
  height: number
): void {
  const ink = BACKGROUND
  const paper = PALETTE.white

  if (state.screen.fadeAlpha > 0.002) {
    ctx.globalAlpha = Math.min(1, state.screen.fadeAlpha)
    ctx.fillStyle = state.screen.fadeColour === 'white' ? paper : ink
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
  }

  const paint = transitionPaint(state.transition)
  if (!paint || paint.cover <= 0.002) return
  ctx.globalAlpha = Math.min(1, paint.cover)
  ctx.fillStyle = paint.tone === 'white' ? paper : ink
  const cover = Math.min(1, paint.cover)
  switch (paint.wipe) {
    case 'left':
      ctx.fillRect(0, 0, width * cover, height)
      break
    case 'right':
      ctx.fillRect(width * (1 - cover), 0, width * cover, height)
      break
    case 'up':
      ctx.fillRect(0, height * (1 - cover), width, height * cover)
      break
    case 'down':
      ctx.fillRect(0, 0, width, height * cover)
      break
    default:
      ctx.fillRect(0, 0, width, height)
      break
  }
  ctx.globalAlpha = 1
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
  // A shake moves the world, never the window.
  ctx.translate(
    offsetX - view.x * TILE_SIZE + state.screen.shakeX,
    offsetY - view.y * TILE_SIZE + state.screen.shakeY
  )
  const room = state.room
  if (room) {
    // Nothing outside the room is drawn: the black around it is the screen of a
    // handheld, not a meadow seen through a hole in the wall.
    ctx.beginPath()
    ctx.rect(
      room.col * TILE_SIZE,
      room.row * TILE_SIZE,
      room.cols * TILE_SIZE,
      room.rows * TILE_SIZE
    )
    ctx.clip()
  }
  drawGround(ctx, project, view)
  drawPortals(ctx, project, view, options.now)
  drawCharacters(ctx, project, state, view)
  ctx.restore()

  drawDialogue(
    ctx,
    state,
    options.cols * TILE_SIZE,
    options.rows * TILE_SIZE,
    options.now
  )
  drawOverlay(ctx, state, canvas.width, canvas.height)
}
