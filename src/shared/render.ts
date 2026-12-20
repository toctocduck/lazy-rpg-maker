// Drawing. One entry point, called by the editor preview and by the exported
// page, so the two cannot drift apart.

import {
  here,
  FEET_IN_CELL,
  KIND_CATEGORY,
  JOURNAL_STATE_NAMES,
  NOTE_LINES,
  PHASE_NAMES,
  QUEST_KINDS,
  RIDE_SEAT,
  TILE_SIZE,
  findPicture,
  findSheet,
  IDLE_FRAME_SECONDS,
  isAnimated,
  phaseLight,
  portalExitDirection,
  tileAt,
  type BoxStyle,
  type Character,
  type CharacterKind,
  type Direction,
  type EmoteSign,
  type FontStyle,
  type GameMap,
  type JournalPage,
  type PictureFit,
  type Project,
  inMap,
  TILE_INDEX,
  TILES,
  dayOfSeason,
  farmOf,
  seasonOf,
  SEASON_NAMES,
  type Season
} from './doc'


import {
  actorViewOf,
  bagLoad,
  bagRows,
  CREATOR_ROWS,
  cardById,
  camera,
  clockText,
  currentPhase,
  dossierCards,
  isVisible,
  itemById,
  journalEntries,
  journalHasNews,
  openChapter,
  menuEntries,
  partyLine,
  pauseEntries,
  pickRows,
  cropKey,
  cropStage,
  cellInFront,
  sceneMap,
  friendsCount,
  friendshipRuns,
  fightsInTheOpen,
  heroCard,
  SHOVE_SECONDS,
  SPARK_SECONDS,
  SWING_SECONDS,
  transitionPaint,
  walkFrame,
  type BagEntry,
  type CreatorRow,
  type DossierCard,
  type GameState,
  type MenuChoice,
  type PauseChoice,
  type View
} from './game'
/**
 * The frame a thing is drawn in. While it walks, the walk cycle; standing
 * still, an ANIMATED kind alternates its two idle frames 0.6 s apart,
 * and everything else stays on the first frame.
 */
function frameFor(kind: CharacterKind, walk: number, clock: number): number {
  if (walk > 0) return walkFrame(walk)
  return isAnimated(kind) ? Math.floor(clock / IDLE_FRAME_SECONDS) % 2 : 0
}
import {
  drawFeetShadow,
  ART_TILE,
  CHARACTER_HEIGHT,
  SEAT_LINE,
  PORTAL_FRAMES,
  characterImage,
  emoteImage,
  hintImage,
  itemImage,
  plantImage,
  portalFrame,
  portalImage,
  seasonColour,
  tileImage,
  tileVariantAt
} from './art'
import {
  CLOTH,
  DOLL_HEIGHT,
  DOLL_WIDTH,
  HAIRS,
  SKINS,
  bodyShort,
  bottomName,
  dollFrame,
  hairName,
  topName,
  type Doll
} from './doll'
import { directionRow, frameBox, shapeFor } from './assets'
import { CURSOR_MIDDLE, CURSOR_ZONE, cursorAt, fightChoices, type Fight } from './fight'
import { pictureImage, sheetImage } from './sheets'
import { finishPixels, marsPixels, noirPixels } from './look'
import { PALETTE } from './palette'
import {
  drawPixelText,
  faceMetrics,
  pixelHeight,
  pixelWidth,
  type PixelFace
} from './pixel-font'
import { t } from './i18n'

export interface Viewport {
  /** How many tiles fit on screen. */
  cols: number
  rows: number
  /** Device pixels per world pixel: always a whole number, so pixels stay square. */
  scale: number
}

/**
 * The frame the game is seen through, in tiles: twenty by eighteen, the shape
 * of a Game Boy screen. It never changes with the window. A map can be any size
 * and the camera walks through it; what the player looks at is always this
 * window, so a scene reads the same on a laptop, a phone and a projector.
 */
export const FRAME_COLS = 20
export const FRAME_ROWS = 18

/** The most a world pixel may be blown up: past this a tile is a poster. */
const MAX_SCALE = 8

/**
 * Works out the zoom of the frame in a window.
 *
 * Only the zoom follows the machine, and it is the biggest whole number of
 * device pixels per world pixel that still fits: a tile is 16 pixels and half a
 * pixel is a blurry pixel. The room the zoom cannot use is backdrop, never more
 * world.
 */
export function chooseViewport(width: number, height: number): Viewport {
  const zoomCols = Math.floor(width / (FRAME_COLS * TILE_SIZE))
  const zoomRows = Math.floor(height / (FRAME_ROWS * TILE_SIZE))
  const scale = Math.max(1, Math.min(MAX_SCALE, Math.min(zoomCols, zoomRows)))
  return { cols: FRAME_COLS, rows: FRAME_ROWS, scale }
}

/** The widest a world pixel may be drawn when the picture is fitted to a screen. */
const FIT_MAX_SCALE = 4

/** Under this width or height a window cannot spare room for a frame. */
export const SMALL_STAGE_WIDTH = 900
export const SMALL_STAGE_HEIGHT = 600

export interface Stage extends Viewport {
  /** How big the canvas is shown, in CSS pixels. */
  cssWidth: number
  cssHeight: number
  /**
   * True when the picture takes the whole window instead of floating in a
   * frame: the screen is small enough that the frame would be the bigger of
   * the two.
   */
  edgeToEdge: boolean
}

/**
 * The size of the frame on a screen, for the window that shows a game: the
 * editor's Play mode and the page an exported game is.
 *
 * A whole zoom is the crisp one, and it is what a monitor gets: the picture
 * floats in its frame, in the middle of the screen, exactly as it always did.
 *
 * A phone or a tablet is a different machine: twenty tiles of sixteen pixels
 * are not much wider than the glass, and a whole zoom there leaves the game in
 * a little box. So on a screen that is small, or whose main pointer is a
 * finger, the frame is fitted instead: as big as the screen allows, in both
 * directions, and drawn at a zoom high enough that the browser only ever
 * shrinks it — a world pixel is never invented to fill a gap.
 *
 * `density` is the device pixels per CSS pixel, which decides how much detail
 * the canvas should hold before the screen shrinks it. `finger` says the main
 * way of pointing is a thumb, which is what tells a tablet apart from a
 * monitor of the same size.
 */
export function fitStage(width: number, height: number, density = 1, finger = false): Stage {
  const naturalW = FRAME_COLS * TILE_SIZE
  const naturalH = FRAME_ROWS * TILE_SIZE
  const fit = Math.min(width / naturalW, height / naturalH)
  const whole = Math.min(MAX_SCALE, Math.floor(fit))
  const framed = (): Stage => ({
    cols: FRAME_COLS,
    rows: FRAME_ROWS,
    scale: whole,
    cssWidth: naturalW * whole,
    cssHeight: naturalH * whole,
    edgeToEdge: false
  })
  const cramped = finger || width < SMALL_STAGE_WIDTH || height < SMALL_STAGE_HEIGHT
  // A monitor keeps the whole zoom, even when it leaves a wide backdrop: that
  // is the crisp picture, and it is what a desk is for.
  if (!cramped) return framed()
  // On a small screen a whole zoom is still kept while it nearly fills the
  // glass: at most a tenth of the room goes to the backdrop.
  if (whole >= 1 && whole >= fit * 0.9) return framed()
  const wanted = Math.ceil(fit * Math.max(1, Math.min(3, density)))
  const scale = Math.max(1, Math.min(FIT_MAX_SCALE, wanted))
  return {
    cols: FRAME_COLS,
    rows: FRAME_ROWS,
    scale,
    cssWidth: Math.max(1, Math.floor(naturalW * fit)),
    cssHeight: Math.max(1, Math.floor(naturalH * fit)),
    edgeToEdge: true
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

/**
 * Covers the whole window, letterbox bars included: a screen of its own is
 * black everywhere, not only over the world. The transform is reset for the
 * fill because the canvas can be wider than the world.
 */
function coverScreen(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

const FONTS: Record<FontStyle, string> = {
  system: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
  wide: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
  // The pixel faces are drawn, not written: the family never reaches the canvas.
  unscii: 'monospace',
  pocket: 'monospace',
  'pocket-bold': 'monospace',
  'pocket-round': 'monospace'
}

const FONT_SIZE: Record<FontStyle, number> = {
  system: 17,
  mono: 16,
  serif: 17,
  wide: 17,
  unscii: 17,
  pocket: 17,
  'pocket-bold': 17,
  'pocket-round': 17
}
const TRACKING: Record<FontStyle, number> = {
  system: 0,
  mono: 0,
  serif: 0,
  wide: 1.6,
  unscii: 0,
  pocket: 0,
  'pocket-bold': 0,
  'pocket-round': 0
}

/** The three faces that are drawn pixel by pixel instead of asked to the system. */
const PIXEL_FACES = new Set<FontStyle>(['pocket', 'pocket-bold', 'pocket-round', 'unscii'])

interface BoxLook {
  fill: string
  border: string
  line: number
  radius: number
  body: string
  speaker: string
}

/** One place where the look of every box is decided. */
function boxLook(project: Project): BoxLook {
  const style: BoxStyle = project.style.box
  const tone = project.style.text
  if (style === 'gba') {
    return {
      fill: '#f2e7cd',
      border: PALETTE.stoneDark,
      line: 3,
      radius: 4,
      body: PALETTE.ink,
      speaker: PALETTE.tunicDark
    }
  }
  if (style === 'parchment') {
    return {
      fill: '#e6d8b8',
      border: PALETTE.woodDark,
      line: 3,
      radius: 2,
      body: PALETTE.ink,
      speaker: PALETTE.roofDark
    }
  }
  if (style === 'plain') {
    return {
      fill: '#0c0e13',
      border: PALETTE.stoneDark,
      line: 1,
      radius: 0,
      body: tone === 'cream' ? PALETTE.cream : tone === 'white' ? PALETTE.white : PALETTE.ink,
      speaker: PALETTE.gold
    }
  }
  return {
    fill: '#0c0e13',
    border: PALETTE.stoneDark,
    line: 2,
    radius: 10,
    body: tone === 'cream' ? PALETTE.cream : tone === 'white' ? PALETTE.white : PALETTE.ink,
    speaker: PALETTE.leaf
  }
}

/** The three sizes of the text of a game, as a multiplier. */
function sizeFactor(project: Project): number {
  if (project.style.size === 'small') return 0.86
  if (project.style.size === 'large') return 1.18
  return 1
}

/** What every text call needs to know about the font it is drawing with. */
interface TextMark {
  project: Project
  size: number
}

const textMarks = new WeakMap<CanvasRenderingContext2D, TextMark>()

/**
 * Picks the font for the next lines of text. A system face goes through the
 * canvas as it always did; a pixel face is remembered and drawn by hand, because
 * there is no font file to load and there never will be.
 */
export function useText(ctx: CanvasRenderingContext2D, project: Project, size = 17): void {
  const real = Math.max(7, Math.round(size * sizeFactor(project)))
  textMarks.set(ctx, { project, size: real })
  if (PIXEL_FACES.has(project.style.font)) {
    ctx.letterSpacing = '0px'
    return
  }
  const family = FONTS[project.style.font]
  const base = FONT_SIZE[project.style.font]
  ctx.font = `${Math.round((real / 17) * base)}px ${family}`
  ctx.letterSpacing = `${TRACKING[project.style.font]}px`
}

/** How many of its own pixels a pixel glyph takes: whole, always. */
function pixelScaleFor(size: number): number {
  return Math.max(1, Math.min(4, Math.round(size / 7)))
}

/** Draws a line of text with the font of the world, align and baseline included. */
function writeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth?: number
): void {
  const mark = textMarks.get(ctx)
  if (!mark || !PIXEL_FACES.has(mark.project.style.font)) {
    if (maxWidth === undefined) ctx.fillText(text, x, y)
    else ctx.fillText(text, x, y, maxWidth)
    return
  }
  const align =
    ctx.textAlign === 'center' ? 'center' : ctx.textAlign === 'right' ? 'right' : 'left'
  const baseline = ctx.textBaseline === 'middle' ? 'middle' : 'top'
  let scale = pixelScaleFor(mark.size)
  let line = text
  // Nothing is ever cut by the edge of a box: the line is made smaller, and if
  // even one pixel per pixel does not fit, it ends with a line of dots. A text
  // that disappears is worse than a text that is shorter.
  const face = mark.project.style.font as PixelFace
  const metrics = faceMetrics(face)
  if (maxWidth !== undefined && maxWidth > 0) {
    while (scale > 1 && pixelWidth(line, face) * scale > maxWidth) scale -= 1
    if (pixelWidth(line, face) * scale > maxWidth) {
      const room = Math.max(1, Math.floor(maxWidth / scale / (metrics.width + metrics.gap)) - 1)
      line = `${line.slice(0, room).trimEnd()}…`
    }
  }
  drawPixelText(ctx, line, x, y, {
    scale,
    face,
    align,
    baseline
  })
}

/** One block of words, set in the biggest size that fits the lines allowed. */
export interface TextBlock {
  lines: string[]
  scale: number
  lineHeight: number
  height: number
}

/** Breaks a text into the lines that fit `maxWidth`, one space at a time. */
function wrapAt(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  scale: number
): string[] {
  const mark = textMarks.get(ctx)
  const pixel = !!mark && PIXEL_FACES.has(mark.project.style.font)
  const fits = (line: string): boolean =>
    pixel
      ? pixelWidth(line, mark.project.style.font as PixelFace) * scale <= maxWidth
      : ctx.measureText(line).width <= maxWidth
  const out: string[] = []
  // A break the writer asked for is a break: the card is not a wrapping machine.
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean)
    let line = ''
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (line && !fits(next)) {
        out.push(line)
        line = word
      } else {
        line = next
      }
    }
    out.push(line)
  }
  return out.length ? out : ['']
}

/**
 * A title, whole. Text that does not fit is set on more lines, in the biggest
 * size that fits the number of lines the card can hold, and it never ends with
 * dots: a chapter called "La banda e i tre plettri di Borgotrebbia" is a chapter
 * called that, on two lines if it has to be.
 */
export function titleBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
  gap = 2
): TextBlock {
  const mark = textMarks.get(ctx)
  const pixel = !!mark && PIXEL_FACES.has(mark.project.style.font)
  if (!pixel) {
    const lineHeight = Math.round((mark?.size ?? 12) * 1.25)
    const lines = wrapAt(ctx, text, maxWidth, 1)
    return { lines, scale: 1, lineHeight, height: lines.length * (lineHeight + gap) - gap }
  }
  const face = mark.project.style.font as PixelFace
  let scale = pixelScaleFor(mark.size)
  let lines = wrapAt(ctx, text, maxWidth, scale)
  while (scale > 1 && lines.length > maxLines) {
    scale -= 1
    lines = wrapAt(ctx, text, maxWidth, scale)
  }
  const lineHeight = faceMetrics(face).height * scale
  return { lines, scale, lineHeight, height: lines.length * (lineHeight + gap) - gap }
}

/** How wide a block of words is, in the pixels of the canvas. */
function blockWidth(ctx: CanvasRenderingContext2D, block: TextBlock): number {
  const mark = textMarks.get(ctx)
  const pixel = !!mark && PIXEL_FACES.has(mark.project.style.font)
  let widest = 0
  for (const line of block.lines) {
    const width = pixel
      ? pixelWidth(line, mark.project.style.font as PixelFace) * block.scale
      : ctx.measureText(line).width
    widest = Math.max(widest, width)
  }
  return widest
}

/** Draws a block of words at a point, honouring the alignment already set. */
function drawBlock(
  ctx: CanvasRenderingContext2D,
  block: TextBlock,
  x: number,
  y: number,
  gap = 2
): void {
  const mark = textMarks.get(ctx)
  const pixel = !!mark && PIXEL_FACES.has(mark.project.style.font)
  const align =
    ctx.textAlign === 'center' ? 'center' : ctx.textAlign === 'right' ? 'right' : 'left'
  const baseline = ctx.textBaseline === 'middle' ? 'middle' : 'top'
  block.lines.forEach((line, index) => {
    const top = y + index * (block.lineHeight + gap)
    if (pixel) {
      drawPixelText(ctx, line, x, top, {
        scale: block.scale,
        face: mark.project.style.font as PixelFace,
        align,
        baseline
      })
    } else {
      ctx.fillText(line, x, top)
    }
  })
}

/**
 * How tall a line of text is, in the world's own pixels, with the font that was
 * just picked. Panels lay themselves out with this instead of guessing: a pixel
 * face draws whole multiples of its glyphs, so a footer placed thirteen pixels
 * from a border has its feet cut off the moment the size setting changes.
 */
function lineBox(ctx: CanvasRenderingContext2D): number {
  const mark = textMarks.get(ctx)
  if (!mark) return 12
  if (PIXEL_FACES.has(mark.project.style.font)) {
    return pixelHeight(mark.project.style.font as PixelFace) * pixelScaleFor(mark.size)
  }
  return Math.round(mark.size * 1.25)
}

/** How wide a line is in the font of the world: pixels, or a measure. */
function textWidth(ctx: CanvasRenderingContext2D, text: string): number {
  const mark = textMarks.get(ctx)
  if (mark && PIXEL_FACES.has(mark.project.style.font)) {
    return pixelWidth(text) * pixelScaleFor(mark.size)
  }
  return ctx.measureText(text).width
}

/**
 * The preview strip in the rules window: the box, the face and the size of the
 * game, drawn with the very code that draws a dialogue, so the two cannot drift
 * apart. One line, no wrapping: the point is the look of the letters.
 */
export function drawTextPreview(
  ctx: CanvasRenderingContext2D,
  project: Project,
  text: string,
  width: number,
  height: number
): void {
  const look = boxLook(project)
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = look.fill
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = look.border
  ctx.lineWidth = look.line
  ctx.strokeRect(look.line / 2, look.line / 2, width - look.line, height - look.line)
  ctx.fillStyle = look.body
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  useText(ctx, project)
  writeText(ctx, text, 8, Math.round(height / 2) - 5)
  ctx.restore()
}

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
  /** False for somebody standing on a mount or in the water: no ground to shade. */
  shadow?: boolean
  /** The greens of the season, for the things that are drawn with leaves. */
  season?: Season
}

/**
 * The kinds that are part of a wall rather than standing in front of it. Their
 * picture fills the cell of the wall, so it is drawn four pixels lower than a
 * walker's.
 */
const WALL_HUNG: CharacterKind[] = ['window']

/**
 * The one frame a body is drawn from, as a box inside an image: the cell of its
 * sheet when the card has one and the sheet is loaded, its doll when it has one,
 * and the drawing of its kind otherwise. The overworld and the battle both draw
 * from this frame, so a body is the same picture everywhere it stands.
 *
 * The order is the one lookOf hands a card over in — the sheet first, then the
 * hero the player made, then the doll of the card, then the drawing of its kind —
 * so the two can never disagree about who is being drawn: what the sheet says is
 * read before anything else, and a card that names one is drawn from it here and
 * in the battle alike.
 */
export interface SpriteFrame {
  image: CanvasImageSource
  /** The box of the frame inside the image. */
  x: number
  y: number
  w: number
  h: number
}

export function spriteFrameOf(
  project: Project,
  character: Character,
  direction: Direction,
  step: number,
  season?: Season
): SpriteFrame {
  const sheet = character.sheetId ? findSheet(project, character.sheetId) : null
  const image = sheet ? sheetImage(sheet.id, sheet.png) : null
  if (sheet && image) {
    const shape = shapeFor(sheet.kind)
    const row = shape.rows > 1 ? directionRow(direction) : 0
    const col = shape.cols > 1 ? step % shape.cols : 0
    const box = frameBox(shape, row, col)
    return { image, x: box.x, y: box.y, w: box.w, h: box.h }
  }
  if (character.doll) {
    const frame = dollFrame(character.doll, direction, step)
    return { image: frame, x: 0, y: 0, w: frame.width, h: frame.height }
  }
  const sprite = characterImage(character.kind, direction, step, season)
  return { image: sprite, x: 0, y: 0, w: sprite.width, h: sprite.height }
}

/** The whole of a canvas as one frame, for a drawing that comes with the app. */
function wholeFrame(image: HTMLCanvasElement): SpriteFrame {
  return { image, x: 0, y: 0, w: image.width, h: image.height }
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
  // One rule for the frame, shared with the battle: the sheet's cell, the doll,
  // or the drawing of the kind.
  const frame = spriteFrameOf(project, character, place.direction, place.step, place.season)
  const opacity = place.opacity ?? 1
  if (opacity <= 0.01) return
  // What hangs on a wall fills its cell from the top of the wall to the sill: it
  // is not a walker, so its picture drops the few pixels between the feet of one
  // and the floor of the cell.
  const drop = WALL_HUNG.includes(character.kind) ? 4 : 0

  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity))
  ctx.translate(
    Math.round(place.x + (place.offsetX ?? 0)),
    Math.round(place.y + (place.offsetY ?? 0) + drop)
  )
  if (place.shadow !== false) drawFeetShadow(ctx, character.kind)
  const scale = place.scale ?? 1
  if (scale !== 1) ctx.scale(scale, scale)

  // Every frame is a cell wide and a character tall, so the feet fall on the
  // floor exactly where they always did.
  ctx.drawImage(
    frame.image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    -frame.w / 2,
    -frame.h,
    frame.w,
    frame.h
  )
  ctx.restore()
}

/**
 * A sign over a head. It rides a couple of pixels up while it shows and fades at
 * the end of its step, so it reads as a gesture and not as part of the map. The
 * tail of the bubble hangs just above the head of the character it speaks for.
 */
function drawEmote(
  ctx: CanvasRenderingContext2D,
  emote: { sign: EmoteSign; t: number },
  x: number,
  y: number
): void {
  const left = Math.min(1, Math.max(0, emote.t))
  const rise = Math.round(2 * Math.sin(left * Math.PI))
  const alpha = left > 0.8 ? 1 - (left - 0.8) / 0.2 : 1
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  ctx.drawImage(
    emoteImage(emote.sign),
    Math.round(x - ART_TILE / 2),
    Math.round(y - CHARACTER_HEIGHT - ART_TILE + 2 - rise)
  )
  ctx.restore()
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  view: View
): void {
  const firstCol = Math.max(0, Math.floor(view.x))
  const firstRow = Math.max(0, Math.floor(view.y))
  const lastCol = Math.min(here(project).map.cols - 1, Math.ceil(view.x + view.cols))
  const lastRow = Math.min(here(project).map.rows - 1, Math.ceil(view.y + view.rows))
  const season = seasonOf(project, state.day)
  const farm = farmOf(project).enabled
  const tilled = farm ? new Set(state.tilled) : null
  // Il suolo che la storia dà alla scena adesso: una città in rovina si disegna
  // dalla stessa mappa che si attraversa, o l'occhio e i piedi non sono d'accordo.
  const map = sceneMap(project, state)

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const tileFrame = Math.floor(state.clock / IDLE_FRAME_SECONDS) % 2
      const key = cropKey(state.placeId, col, row)
      const turned = tilled?.has(key) === true
      const value = turned ? TILE_INDEX.soil : tileAt(map, col, row)
      const image = tileImage(value, tileVariantAt(col, row), tileFrame, season)
      const x = col * TILE_SIZE
      const y = row * TILE_SIZE
      ctx.drawImage(image, x, y)
      drawShore(ctx, map, col, row, value, x, y, season)
      // What is growing stands on the ground and under the people: a field is
      // something the hero walks past, not a thing in the way.
      const planted = farm ? state.crops[key] : undefined
      if (planted) ctx.drawImage(plantImage(cropStage(project, planted)), x, y)
    }
  }
}

/**
 * The grounds wet enough to have a bank of their own, with the colour of the bank:
 * the water, the marsh the river leaves behind and the lava of the inferno. Each one
 * lays its own dark along the side where it meets another ground, so a pond, a
 * flooded field and a lake of fire all have a shore — and a field of one of them has
 * no seams at all.
 */
const SHORES: Array<{ tile: number; colour: string }> = [
  { tile: TILE_INDEX.water, colour: PALETTE.waterDark },
  { tile: TILE_INDEX.marsh, colour: PALETTE.marshDark },
  { tile: TILE_INDEX.lava, colour: PALETTE.lavaDark }
]

/**
 * The line where one ground meets another: a pond gets a dark rim on the water
 * side, and the lawn that touches it (or the sand) gets a shaded edge. Two
 * grounds that butt against each other with hard pixels read as a drawing of a
 * grid; a rim reads as a bank.
 */
function drawShore(
  ctx: CanvasRenderingContext2D,
  map: GameMap,
  col: number,
  row: number,
  value: number,
  x: number,
  y: number,
  season: Season = 'spring'
): void {
  const at = (c: number, r: number): number => (inMap(map, c, r) ? tileAt(map, c, r) : value)
  const up = at(col, row - 1)
  const down = at(col, row + 1)
  const left = at(col - 1, row)
  const right = at(col + 1, row)
  const shore = SHORES.find((one) => one.tile === value)
  if (shore) {
    const bank = (other: number): boolean => other !== value
    ctx.fillStyle = shore.colour
    if (bank(up)) ctx.fillRect(x, y, TILE_SIZE, 1)
    if (bank(left)) ctx.fillRect(x, y, 1, TILE_SIZE)
    if (bank(right)) ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE)
    if (bank(down)) ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1)
    return
  }
  const sand = TILES.findIndex((tile) => tile.name === 'Sand')
  if (value !== TILE_INDEX.grass && value !== TILE_INDEX.path) return
  // Grass that runs along water or sand, and the road that runs along the lawn:
  // a darker edge on the side where the two grounds meet. A lawn that meets the
  // marsh or the lava is a scorched bank too, and gets the same edge.
  const edge = (other: number): boolean =>
    other === TILE_INDEX.water || other === TILE_INDEX.marsh || other === TILE_INDEX.lava || other === sand
  ctx.fillStyle = value === TILE_INDEX.path ? PALETTE.sandDark : seasonColour(season, 'grassDark')
  if (value === TILE_INDEX.path) {
    const lawn = (other: number): boolean => other === TILE_INDEX.grass
    if (lawn(up)) ctx.fillRect(x, y, TILE_SIZE, 1)
    if (lawn(left)) ctx.fillRect(x, y, 1, TILE_SIZE)
    if (lawn(right)) ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE)
    if (lawn(down)) ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1)
    return
  }
  if (edge(up)) ctx.fillRect(x, y, TILE_SIZE, 1)
  if (edge(left)) ctx.fillRect(x, y, 1, TILE_SIZE)
  if (edge(right)) ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE)
  if (edge(down)) ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1)
}

/** Portals are floor pieces: drawn over the ground, under everybody. */
function drawPortals(
  ctx: CanvasRenderingContext2D,
  project: Project,
  view: View,
  now: number
): void {
  const map = here(project).map
  for (const portal of here(project).portals) {
    // A door outside the map is a door nowhere: a scene shrunk after it was put
    // down leaves it beyond the edge, and the picture says so by not showing it.
    if (!inMap(map, portal.col, portal.row)) continue
    if (
      portal.col < view.x - 1 ||
      portal.row < view.y - 1 ||
      portal.col > view.x + view.cols + 1 ||
      portal.row > view.y + view.rows + 1
    ) {
      continue
    }
    // A way out of the picture is the picture itself: the ground the maker painted
    // stays under the hero's feet, and the arrow that blinks when the hero comes
    // near says there is somewhere else this way. Nothing to draw here.
    if (portal.kind === 'edge') continue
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
  /**
   * Set when the character is sitting on a seat: the line of the sprite the body
   * is cut at, because the legs of somebody on a chair are behind the seat.
   */
  seat?: number
  /** The greens of the moment, for whatever is drawn with leaves. */
  season?: Season
  /**
   * True for a follower of the line. On the same line as the hero — the two
   * cells of a corner — the tail is drawn first, so the hero is over it.
   */
  tail?: boolean
}

/**
 * What a person can sit on. A chair is the only seat the palette has, and the art
 * of it is drawn in the four directions for this: the sitter takes the facing of
 * the chair, so a chair facing the room holds somebody looking at the player.
 */
const SEATS: CharacterKind[] = ['chair']

/** The seat under a cell of the scene, if there is one. */
function seatAt(characters: Character[], col: number, row: number): Character | null {
  for (const one of characters) {
    if (!SEATS.includes(one.kind)) continue
    if (Math.floor(one.x) === col && Math.floor(one.y) === row) return one
  }
  return null
}

/**
 * The chair a character of that kind would be sitting on, standing on this cell.
 *
 * The rule is one rule and it lives here, because the desk and the game both draw
 * the scene: a person left standing in a chair on the map and sitting in the game
 * would be two pictures of one world. Only a character sits — a table on a chair
 * is a mistake, not a guest — and the seat decides which way the sitter looks.
 */
export function chairUnder(
  characters: Character[],
  kind: CharacterKind,
  col: number,
  row: number
): Character | null {
  if (KIND_CATEGORY[kind] !== 'character') return null
  return seatAt(characters, col, row)
}

/** The hero blinks while untouchable, so a blow that did not land is seen. */
function heroOpacity(state: GameState): number {
  if (state.hurt <= 0) return 1
  return Math.floor(state.clock * 14) % 2 === 0 ? 0.35 : 1
}

/**
 * The card a body is drawn from.
 *
 * One order, and it is the same one spriteFrameOf draws in, because the map and
 * the battle ask the same question of the same helper: the sheet of the card,
 * then the hero the player made, then the doll of the card, then the drawing of
 * its kind. A card that names a sheet therefore keeps it — a cat whose card has
 * a hand-drawn sheet is a cat in the field and in the battle, and no recipe of
 * the maker's is put over that face. The recipe of the maker is worn only by a
 * card that has nothing drawn of its own.
 *
 * A scene that made the player somebody else wins over both — the face of the
 * maker's hero is not the face of the body a chapter put them in — so the recipe
 * is worn by the hero's own card and by nothing else.
 */
export function lookOf(character: Character, state: GameState, isHero: boolean): Character {
  if (!isHero || !state.heroDoll) return character
  if (character.kind !== 'hero') return character
  // A sheet is the first place a body is drawn from, so a card that names one is
  // handed over exactly as its card says and the recipe of the maker never gets
  // between the maker and the drawing they imported.
  if (character.sheetId) return character
  return { ...character, doll: state.heroDoll, sheetId: null }
}

function drawCharacters(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  view: View
): void {
  const standing: Standing[] = []
  // What the hero is on, if anything: it is drawn under them instead of where
  // the world put it, and the hero is lifted onto its back.
  const mount = state.riding
    ? here(project).characters.find((entry) => entry.id === state.riding) ?? null
    : null
  const seat = mount ? RIDE_SEAT[mount.kind] : 0

  const season = seasonOf(project, state.day)
  const emote = state.emote
  const sceneCharacters = here(project).characters
  // The hero is a person, not a prop of one scene: when the hero walks into a
  // scene that does not list them, they still walk in.
  const characters = sceneCharacters.some((entry) => entry.id === state.heroId)
    ? sceneCharacters
    : [
        ...sceneCharacters,
        ...project.places
          .flatMap((place) => place.characters)
          .filter((entry) => entry.id === state.heroId)
      ]

  for (const character of characters) {
    const isHero = character.id === state.heroId
    const foe = isHero ? undefined : state.foes?.[character.id]
    // A creature that fell in the open is gone: not drawn, and its cell is free.
    if (foe?.fallen) continue
    const actor = actorViewOf(state, character.id)
    // Two ways of not being there: the scene hid it, or its gate is still shut.
    const visible = isHero ? true : actor.visible && isVisible(state, character)
    if (!visible) continue
    // A horse does not stand in the field while somebody is sitting on it.
    if (!isHero && mount && character.id === mount.id) continue
    const direction = isHero
      ? state.hero.direction
      : actor.direction ?? character.direction
    const step = frameFor(character.kind, isHero ? state.hero.steps : actor.walk, state.clock)
    const baseX = isHero ? state.hero.x : character.x + 0.5
    const baseY = isHero ? state.hero.y : character.y + FEET_IN_CELL
    // Whoever stands outside the map is not in the picture: a scene shrunk after
    // somebody was put down leaves them past the edge, and the game shows the
    // edge, not them. The editor still draws them, which is where they are fixed.
    const cellX = isHero ? state.hero.x : character.x
    const cellY = isHero ? state.hero.y : character.y
    if (!inMap(here(project).map, Math.floor(cellX), Math.floor(cellY))) continue
    // The face the player made, or the body a chapter gave them: the card says.
    const look = lookOf(character, state, isHero)
    // A creature that has just been struck steps back from the blow: a few
    // pixels along the line it is not looking at.
    const back = foe && foe.shove > 0 ? Math.sin((foe.shove / SHOVE_SECONDS) * Math.PI) * 4 : 0
    const shoveX = direction === 'left' ? back : direction === 'right' ? -back : 0
    const shoveY = direction === 'up' ? back : direction === 'down' ? -back : 0
    // A chair under the feet of somebody who can sit: the chair decides which way
    // they look, the legs go behind the seat, and the sitter is drawn after it.
    const chair = chairUnder(characters, character.kind, Math.floor(cellX), Math.floor(cellY))
    const sits = chair !== null
    const entry: Standing = {
      character: look,
      x: baseX * TILE_SIZE,
      y: baseY * TILE_SIZE,
      direction: sits ? chair.direction : direction,
      step: sits ? 0 : step,
      opacity: isHero ? heroOpacity(state) : actor.opacity,
      scale: isHero ? 1 : actor.scale,
      offsetX: isHero ? 0 : actor.offsetX + shoveX,
      offsetY: isHero ? -seat : actor.offsetY + shoveY,
      // Half a pixel more than the chair: on the same cell, the one drawn later
      // is the one in front, and the person is in front of the chair's back.
      sortY: baseY * TILE_SIZE + (isHero ? 0 : actor.offsetY) + (sits ? 0.5 : 0),
      seat: sits ? SEAT_LINE : undefined,
      season
    }
    standing.push(entry)
  }

  // The party: the ones who walk with the hero, in the cells the line gave them.
  // Each is drawn from its own card, so a follower has its own doll or sheet, its
  // own facing and its own legs, and follows the walk of the hero because the
  // line steps on the beat of the hero's cell.
  for (const follower of partyLine(state, project)) {
    const walkX = (follower.col + 0.5) * TILE_SIZE
    const walkY = (follower.row + FEET_IN_CELL) * TILE_SIZE
    standing.push({
      character: follower.character,
      x: walkX,
      y: walkY,
      direction: follower.direction,
      step: frameFor(follower.character.kind, state.hero.steps, state.clock),
      opacity: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      sortY: walkY,
      tail: true,
      season
    })
  }

  // The mount carries the hero: same cell, same direction, same step. Which of
  // the two is drawn first depends on where you are looking from: sideways the
  // rider is in front of the animal, and facing the camera, or away from it,
  // the head and the rump of the animal are nearer to you than the rider is.
  if (mount) {
    const facing = state.hero.direction === 'down' || state.hero.direction === 'up'
    standing.push({
      character: mount,
      x: state.hero.x * TILE_SIZE,
      y: state.hero.y * TILE_SIZE,
      direction: state.hero.direction,
      step: frameFor(mount.kind, state.hero.steps, state.clock),
      opacity: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      sortY: state.hero.y * TILE_SIZE + (facing ? 1 : -4),
      season
    })
  }

  // Lower characters are drawn last, so they overlap the ones behind them.
  standing.sort(
    (a, b) => a.sortY - b.sortY || Number(b.tail === true) - Number(a.tail === true)
  )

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
    const swimming = item.character.id === state.heroId && state.swimming
    if (swimming) {
      // In the water only the top of the body shows: the rest is under it.
      ctx.save()
      ctx.beginPath()
      ctx.rect(item.x - 10, item.y - CHARACTER_HEIGHT, 20, 15)
      ctx.clip()
      drawCharacterSprite(ctx, project, item.character, {
        direction: item.direction,
        step: item.step,
        x: item.x,
        y: item.y,
        opacity: item.opacity,
        scale: item.scale,
        offsetX: item.offsetX,
        offsetY: item.offsetY,
        shadow: false
      })
      ctx.restore()
      ctx.fillStyle = PALETTE.waterLit
      ctx.fillRect(Math.round(item.x) - 6, Math.round(item.y) - 6, 12, 1)
      ctx.fillRect(Math.round(item.x) - 3, Math.round(item.y) - 3, 6, 1)
      if (emote && emote.characterId === item.character.id) {
        drawEmote(ctx, emote, item.x + item.offsetX, item.y + item.offsetY)
      }
      continue
    }
    // A person on a chair is cut at the seat: everything below it is the chair's,
    // and a standing pair of legs in front of a chair is a person standing in it.
    // The shadow goes with the legs, because they are not on the floor.
    if (item.seat !== undefined) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(
        Math.round(item.x + item.offsetX) - ART_TILE,
        Math.round(item.y + item.offsetY) - CHARACTER_HEIGHT,
        ART_TILE * 2,
        item.seat
      )
      ctx.clip()
      drawCharacterSprite(ctx, project, item.character, {
        direction: item.direction,
        step: item.step,
        x: item.x,
        y: item.y,
        opacity: item.opacity,
        scale: item.scale,
        offsetX: item.offsetX,
        offsetY: item.offsetY,
        shadow: false
      })
      ctx.restore()
    } else {
      drawCharacterSprite(ctx, project, item.character, {
        direction: item.direction,
        step: item.step,
        x: item.x,
        y: item.y,
        opacity: item.opacity,
        scale: item.scale,
        offsetX: item.offsetX,
        offsetY: item.offsetY,
        shadow: !(mount && item.character.id === state.heroId)
      })
    }
    if (emote && emote.characterId === item.character.id) {
      drawEmote(ctx, emote, item.x + item.offsetX, item.y + item.offsetY)
    }
  }
}

/**
 * The fight in the open, in three small things: the blade that comes out for a
 * fifth of a second, the glint of the shield while the hero stands still with a
 * creature in front, and the spark of a blow turned away.
 */
function drawMelee(ctx: CanvasRenderingContext2D, project: Project, state: GameState): void {
  if (!fightsInTheOpen(project)) return
  const heroX = state.hero.x * TILE_SIZE
  const heroY = state.hero.y * TILE_SIZE
  const [col, row] = cellInFront(state.hero)
  const handX = Math.round(heroX)
  const handY = Math.round(heroY) - 9

  // The blade: a line of white from the hand into the cell in front, with a gold
  // hilt, growing as the arm comes out.
  if (state.swing > 0) {
    const out = 1 - state.swing / SWING_SECONDS
    const reach = 9 + Math.round(out * 7)
    const blade = state.hero.direction
    // A dark edge under the steel, so the blade reads on the grass as well as on
    // stone. The hilt is one gold pixel where the hand is.
    ctx.fillStyle = PALETTE.ink
    if (blade === 'right') ctx.fillRect(handX + 1, handY + 2, reach + 1, 1)
    else if (blade === 'left') ctx.fillRect(handX - reach - 2, handY + 2, reach + 1, 1)
    else if (blade === 'up') ctx.fillRect(handX + 2, handY - reach, 1, reach + 1)
    else ctx.fillRect(handX + 2, handY + 2, 1, reach + 1)
    ctx.fillStyle = PALETTE.gold
    ctx.fillRect(handX - 1, handY - 1, 3, 3)
    ctx.fillStyle = PALETTE.white
    if (blade === 'right') ctx.fillRect(handX + 2, handY, reach, 2)
    else if (blade === 'left') ctx.fillRect(handX - reach - 2, handY, reach, 2)
    else if (blade === 'up') ctx.fillRect(handX, handY - reach, 2, reach)
    else ctx.fillRect(handX, handY + 2, 2, reach)
  }

  // The shield: a glint held in front, dim and then bright, so the hero can see
  // when standing is covering them.
  const foeInFront = here(project).characters.some(
    (who) =>
      who.id !== state.heroId &&
      who.fighter &&
      state.foes?.[who.id]?.fallen !== true &&
      Math.floor(who.x) === col &&
      Math.floor(who.y) === row
  )
  if (state.standing && foeInFront && state.swing <= 0) {
    const shine = Math.floor(state.clock * 6) % 2 === 0 ? PALETTE.white : PALETTE.gold
    const gx = col * TILE_SIZE + TILE_SIZE / 2
    const gy = row * TILE_SIZE + TILE_SIZE / 2
    ctx.fillStyle = shine
    ctx.fillRect(Math.round((gx + heroX) / 2) - 4, Math.round((gy + heroY) / 2) - 4, 8, 1)
    ctx.fillRect(Math.round((gx + heroX) / 2) - 1, Math.round((gy + heroY) / 2) - 6, 2, 5)
  }

  // The spark of a blow that landed on a shield or on a blade.
  if (state.spark) {
    const size = state.spark.left > SPARK_SECONDS * 0.5 ? 3 : 2
    const sx = state.spark.col * TILE_SIZE + TILE_SIZE / 2 - size
    const sy = state.spark.row * TILE_SIZE + TILE_SIZE / 2 - size
    ctx.fillStyle = PALETTE.white
    ctx.fillRect(sx - 2, sy + size, size + 2, size - 1)
    ctx.fillRect(sx + size + 1, sy + size, size + 2, size - 1)
    ctx.fillRect(sx + size, sy - 2, size - 1, size + 2)
    ctx.fillRect(sx + size, sy + size + 1, size - 1, size + 2)
  }
}

/**
 * A blinking chevron next to an edge portal, when the hero is close enough to
 * see it: it says "the path goes on this way" without a line of text.
 */
function drawEdgeHints(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  now: number
): void {
  if (state.transition || state.cutscene) return
  if (Math.floor(now / 320) % 2 === 1) return
  for (const portal of here(project).portals) {
    if (portal.kind !== 'edge') continue
    const dx = portal.col + 0.5 - state.hero.x
    const dy = portal.row + 0.5 - state.hero.y
    if (Math.sqrt(dx * dx + dy * dy) > 2.2) continue
    ctx.globalAlpha = 0.9
    ctx.drawImage(
      hintImage(portalExitDirection(project, portal)),
      portal.col * TILE_SIZE,
      portal.row * TILE_SIZE
    )
    ctx.globalAlpha = 1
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
/**
 * The lines a text breaks into, so a box can be measured before it is drawn.
 * A word longer than the line is broken letter by letter instead of running
 * past the edge: a name with no spaces is still a line that fits.
 */
export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = []
  for (const paragraph of String(text ?? '').split('\n')) {
    const words = paragraph.split(/\s+/).filter((word) => word.length > 0)
    if (!words.length) {
      lines.push('')
      continue
    }
    let line = ''
    for (let word of words) {
      // A single word too long for the line: give it as many lines as it needs.
      while (textWidth(ctx, word) > maxWidth) {
        let cut = word.length - 1
        while (cut > 1 && textWidth(ctx, word.slice(0, cut)) > maxWidth) cut -= 1
        if (line) {
          lines.push(line)
          line = ''
        }
        lines.push(word.slice(0, cut))
        word = word.slice(cut)
      }
      const attempt = line ? `${line} ${word}` : word
      if (line && textWidth(ctx, attempt) > maxWidth) {
        lines.push(line)
        line = word
      } else {
        line = attempt
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

/** One page of a text, and where it sits in the run of them. */
export interface Page {
  /** The lines this page shows, and how many lines a page can hold. */
  lines: string[]
  room: number
  /** How many pages the whole text takes, and which one this is, from zero. */
  pages: number
  page: number
}

/**
 * The page of a text that is showing, chosen from how many lines fit the box.
 *
 * A text too long for its box is read a page at a time, game boy fashion: as
 * many lines as the room allows, and the rest on the next page, so nothing is
 * thrown away and nothing is drawn outside the box. A page number nobody could
 * have asked for is brought back inside the run instead of leaving an empty box
 * on the screen.
 */
export function paginate(lines: string[], room: number, page = 0): Page {
  const holds = Math.max(1, Math.floor(room))
  const pages = Math.max(1, Math.ceil(lines.length / holds))
  const at = Math.max(0, Math.min(Math.floor(page) || 0, pages - 1))
  return { lines: lines.slice(at * holds, at * holds + holds), room: holds, pages, page: at }
}

function drawDialogue(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number,
  now: number
): void {
  const dialogue = state.dialogue
  if (!dialogue) return

  const look = boxLook(project)
  const padding = 16
  const lineHeight = 23
  const x = padding
  const boxWidth = Math.max(120, width - padding * 2)
  // The room any box of words may use: inside the frame, under the strip of the
  // hearts, never nearer an edge than the padding every box keeps.
  const free = freeArea(project, width, height, padding)

  // The answers take room of their own, and they take it from the first line of
  // the node, not from the moment they appear: a page count that changed under
  // the player's finger would put the question back a page.
  const answers = dialogue.choices ?? []
  const awaiting = dialogue.awaiting === true && answers.length > 0
  const rowHeight = 21
  const answerHeight = answers.length ? 14 + answers.length * rowHeight + 4 : 0
  const answerGap = answerHeight ? 8 : 0

  // The text decides how big the box is, but the free area decides how much of
  // it the box may take. What does not fit is read a page at a time instead of
  // the box growing until it meets the bar of the hearts and runs off the top:
  // the lines that are left wait for the action key, and none is lost.
  ctx.textBaseline = 'top'
  useText(ctx, project)
  const lines = wrapLines(ctx, dialogue.lines[dialogue.index] ?? '', boxWidth - 44)
  // A speaker above the words, a breath under them: the rest is theirs.
  const head = dialogue.speaker ? 44 : 26
  const tail = 26
  // The lowest row the box may reach, once the answers have taken theirs.
  const foot = Math.max(
    free.top + head + tail,
    height - padding - (awaiting ? answerHeight + answerGap : 0)
  )
  const paged = paginate(
    lines,
    Math.floor((foot - free.top - head - tail) / lineHeight),
    dialogue.page ?? 0
  )
  // The engine reads these back when the action key is pressed.
  dialogue.pages = paged.pages
  dialogue.page = paged.page
  const shown = paged.lines

  // Upward from where the box has always stood, and never past the top of the
  // free area: a box that met the bar would have to grow the other way.
  const boxHeight = Math.min(
    foot - free.top,
    head + Math.max(1, shown.length) * lineHeight + tail
  )
  const y = Math.max(free.top, foot - boxHeight)

  ctx.fillStyle = look.fill
  if (look.radius > 0) {
    roundRect(ctx, x, y, boxWidth, boxHeight, look.radius)
    ctx.fill()
    ctx.strokeStyle = look.border
    ctx.lineWidth = look.line
    ctx.stroke()
  } else {
    ctx.fillRect(x, y, boxWidth, boxHeight)
    ctx.strokeStyle = look.border
    ctx.lineWidth = look.line
    const half = look.line / 2
    ctx.strokeRect(x + half, y + half, boxWidth - look.line, boxHeight - look.line)
  }

  ctx.fillStyle = look.speaker
  if (dialogue.speaker) writeText(ctx, t(dialogue.speaker), x + 22, y + 16, boxWidth - 44)

  ctx.fillStyle = look.body
  const first = y + (dialogue.speaker ? 44 : 26)
  shown.forEach((line, index) => {
    if (line) writeText(ctx, line, x + 22, first + index * lineHeight, boxWidth - 44)
  })

  // Where you are in a long line: two of three, and it is not a secret. It is
  // written from the right edge inwards, or it would be printed outside the box.
  if (paged.pages > 1) {
    ctx.fillStyle = look.speaker
    ctx.textAlign = 'right'
    writeText(
      ctx,
      `${paged.page + 1}/${paged.pages}`,
      x + boxWidth - 22,
      y + 16,
      boxWidth / 2
    )
    ctx.textAlign = 'left'
  }

  // The arrow of "there is more" only when there is more: with answers on the
  // screen, the cursor of the answers is the thing to look at.
  if (!awaiting && now % 900 < 500) {
    ctx.fillStyle = look.speaker
    ctx.beginPath()
    ctx.moveTo(x + boxWidth - 34, y + boxHeight - 24)
    ctx.lineTo(x + boxWidth - 22, y + boxHeight - 24)
    ctx.lineTo(x + boxWidth - 28, y + boxHeight - 16)
    ctx.closePath()
    ctx.fill()
  }

  if (awaiting) {
    const boxY = height - answerHeight - padding
    ctx.fillStyle = look.fill
    if (look.radius > 0) {
      roundRect(ctx, x, boxY, boxWidth, answerHeight, look.radius)
      ctx.fill()
      ctx.strokeStyle = look.border
      ctx.lineWidth = look.line
      ctx.stroke()
    } else {
      ctx.fillRect(x, boxY, boxWidth, answerHeight)
      ctx.strokeStyle = look.border
      ctx.lineWidth = look.line
      const half = look.line / 2
      ctx.strokeRect(x + half, boxY + half, boxWidth - look.line, answerHeight - look.line)
    }
    answers.forEach((text, index) => {
      const rowY = boxY + 8 + index * rowHeight
      const selected = index === (dialogue.choice ?? 0)
      ctx.fillStyle = selected ? look.speaker : look.body
      if (selected) writeText(ctx, '▶', x + 16, rowY, 16)
      writeText(ctx, text, x + 36, rowY, boxWidth - 60)
    })
  }
  ctx.letterSpacing = '0px'
}

/**
 * A question with two answers, in the same box as the words of the world: the
 * question above, the two answers below with the light of the cursor on one.
 */
function drawAsk(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const ask = state.ask
  if (!ask) return
  const look = boxLook(project)
  const padding = 12
  const lineHeight = 20
  const rowHeight = 18
  const x = padding
  const boxWidth = Math.max(120, width - padding * 2)
  // The question and its answers share the free area, so neither can sit behind
  // the bar of the hearts or run off the bottom of the screen.
  const free = freeArea(project, width, height, padding)

  ctx.textBaseline = 'top'
  useText(ctx, project)
  const lines = wrapLines(ctx, ask.text, boxWidth - 36)
  const answers = [t('Yes'), t('No')]
  const answerHeight = 10 + answers.length * rowHeight
  // The lowest row the question may reach, above the panel of the answers.
  const foot = Math.max(free.top + lineHeight, height - padding - answerHeight - 4)
  // A question longer than one box is read a page at a time. The count of pages
  // rides above the words and takes a line of its own, so the room is measured
  // again once a page is not enough: a question in two pages stays in two.
  const head = 12
  let paged = paginate(
    lines,
    Math.floor((foot - free.top - head - 10) / lineHeight),
    ask.page ?? 0
  )
  if (paged.pages > 1) {
    paged = paginate(
      lines,
      Math.floor((foot - free.top - head - lineHeight - 10) / lineHeight),
      paged.page
    )
  }
  // The engine reads these back: the action key turns the page before it answers.
  ask.pages = paged.pages
  ask.page = paged.page
  const title = paged.pages > 1 ? head + lineHeight : head
  const boxHeight = Math.min(
    foot - free.top,
    title + Math.max(1, paged.lines.length) * lineHeight + 10
  )
  const y = Math.max(free.top, foot - boxHeight)

  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)
  if (paged.pages > 1) {
    ctx.fillStyle = look.speaker
    ctx.textAlign = 'right'
    writeText(
      ctx,
      `${paged.page + 1}/${paged.pages}`,
      x + boxWidth - 16,
      y + 4,
      boxWidth / 2
    )
    ctx.textAlign = 'left'
  }
  ctx.fillStyle = look.body
  paged.lines.forEach((line, index) => {
    if (line) writeText(ctx, line, x + 18, y + title + index * lineHeight, boxWidth - 36)
  })

  const boxY = height - answerHeight - padding
  paintPanel(ctx, x, boxY, boxWidth, answerHeight, look, look.fill)
  answers.forEach((text, index) => {
    const rowY = boxY + 6 + index * rowHeight
    const chosen = index === 0 ? ask.yes : !ask.yes
    ctx.fillStyle = chosen ? look.speaker : look.body
    // A square, drawn and not typed: a glyph would be as wide as the face
    // feels like, and the answer would start under it.
    if (chosen) ctx.fillRect(x + 14, rowY + 5, 6, 6)
    writeText(ctx, text, x + 28, rowY, boxWidth - 46)
  })
  ctx.letterSpacing = '0px'
}

/**
 * The bag. Three looks, one list: the emerald bag with its pockets, the plain
 * red one with a cursor and the word USE next to the row, and the grid of
 * slots. The data is the same, so a game can change its look without losing
 * anything.
 */
function drawBag(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  if (!state.bagOpen) return
  const look = boxLook(project)
  const rows = bagRows(state, project)
  const load = bagLoad(state, project)
  // Everything here is in the world's pixels: a tile is 16, the picture is as
  // wide as the view in tiles, and the scale does the rest.
  const pad = 8
  const boxHeight = Math.min(height - 30, 148)
  const x = pad
  const y = height - boxHeight - 22
  const boxWidth = width - pad * 2

  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)

  ctx.textBaseline = 'top'
  // The title and the number of things in the bag are one line, and the title of
  // a screen sits in the middle of its box.
  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  const title = t('Bag').toUpperCase()
  const titleWidth = textWidth(ctx, title)
  useText(ctx, project, 10)
  const count = `${load.used}/${load.total}`
  const countWidth = textWidth(ctx, count)
  const lineX = Math.round(x + (boxWidth - titleWidth - 6 - countWidth) / 2)

  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  writeText(ctx, title, lineX, y + 7)
  // How full it is, right after the title: a number, not a scolding.
  useText(ctx, project, 10)
  ctx.fillStyle = look.body
  ctx.globalAlpha = 0.75
  writeText(ctx, count, lineX + titleWidth + 6, y + 8)
  ctx.globalAlpha = 1

  // The money, on the right, only when the world has any.
  if (project.coins.enabled) {
    const purse = project.coins.currencies
      .map((currency) => `${state.purse[currency.id] ?? 0} ${currency.symbol}`)
      .join('   ')
    useText(ctx, project, 10)
    ctx.textAlign = 'right'
    ctx.fillStyle = look.speaker
    writeText(ctx, purse, x + boxWidth - 10, y + 8)
    ctx.textAlign = 'left'
  }

  useText(ctx, project, 9)
  const small = lineBox(ctx)
  const footerTop = y + boxHeight - small - 7
  // The grid of slots has no room for names beside the icons, so the chosen one
  // is written in full under the grid, where a list would have put it.
  const nameTop = footerTop - small - 4
  const listTop = y + 30
  const listBottom = (project.bag.style === 'slots' ? nameTop : footerTop) - 8
  if (!rows.length) {
    useText(ctx, project, 11)
    ctx.fillStyle = look.body
    ctx.globalAlpha = 0.8
    writeText(ctx, t('Nothing in the bag.'), x + 12, listTop + 6)
    ctx.globalAlpha = 1
  } else if (project.bag.style === 'slots') {
    drawBagSlots(ctx, project, state, rows, look, x, listTop, boxWidth, listBottom)
  } else {
    drawBagList(ctx, project, state, rows, look, x, listTop, boxWidth, listBottom)
  }

  if (project.bag.style === 'slots') {
    const chosen = rows[state.bagIndex] ? itemById(project, rows[state.bagIndex].id) : null
    useText(ctx, project, 10)
    ctx.fillStyle = look.body
    if (chosen) writeText(ctx, chosen.name, x + 10, nameTop, boxWidth - 20)
  }

  useText(ctx, project, 9)
  ctx.fillStyle = look.speaker
  ctx.globalAlpha = 0.8
  writeText(ctx, t('Enter: use · X: drop · I: close'), x + 10, footerTop)
  ctx.globalAlpha = 1
}

/** The emerald and red bags: a list of rows, with a cursor on the chosen one. */
function drawBagList(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  rows: BagEntry[],
  look: BoxLook,
  x: number,
  top: number,
  boxWidth: number,
  bottom: number
): void {
  const rowHeight = 21
  const visible = Math.max(2, Math.floor((bottom - top) / rowHeight))
  let first = 0
  if (rows.length > visible) {
    first = Math.min(
      Math.max(0, state.bagIndex - Math.floor(visible / 2)),
      rows.length - visible
    )
  }

  for (let i = 0; i < visible; i++) {
    const entry = rows[first + i]
    if (!entry) break
    const item = itemById(project, entry.id)
    if (!item) continue
    const rowY = top + i * rowHeight
    const active = first + i === state.bagIndex

    if (active) {
      ctx.fillStyle =
        project.bag.style === 'red' ? 'rgba(255, 255, 255, 0.10)' : 'rgba(20, 20, 31, 0.12)'
      ctx.fillRect(x + 8, rowY - 2, boxWidth - 16, rowHeight - 1)
      // The little arrow of every menu of that era.
      ctx.fillStyle = look.speaker
      ctx.beginPath()
      ctx.moveTo(x + 12, rowY + 1)
      ctx.lineTo(x + 16, rowY + 5)
      ctx.lineTo(x + 12, rowY + 9)
      ctx.closePath()
      ctx.fill()
    }

    // A strip of colour says which pocket it is: mint for the bag, gold for
    // the things that are part of the story.
    ctx.fillStyle = item.pocket === 'quest' ? PALETTE.gold : PALETTE.leaf
    ctx.fillRect(x + 19, rowY, 2, 10)

    ctx.drawImage(itemImage(item.icon), x + 24, rowY - 2, 12, 12)

    useText(ctx, project, 11)
    ctx.fillStyle = look.body
    writeText(ctx, item.name, x + 41, rowY, boxWidth - 100)
    if (entry.count > 1) {
      ctx.textAlign = 'right'
      writeText(ctx, `×${entry.count}`, x + boxWidth - 12, rowY)
      ctx.textAlign = 'left'
    }
  }
}

/** The grid of slots: same list, laid out like a shelf. */
function drawBagSlots(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  rows: BagEntry[],
  look: BoxLook,
  x: number,
  top: number,
  boxWidth: number,
  bottom: number
): void {
  const cell = 26
  const gap = 4
  const cols = Math.max(3, Math.floor((boxWidth - 20) / (cell + gap)))
  const gridRows = Math.max(1, Math.floor((bottom - top) / (cell + gap)))
  const perPage = cols * gridRows
  const page = Math.floor(state.bagIndex / perPage) * perPage

  for (let i = 0; i < perPage; i++) {
    const index = page + i
    const entry = rows[index]
    const col = i % cols
    const row = Math.floor(i / cols)
    const cellX = x + 10 + col * (cell + gap)
    const cellY = top + row * (cell + gap)

    if (!entry) {
      // An empty slot, so the shelf looks like a shelf.
      ctx.strokeStyle = look.border
      ctx.globalAlpha = 0.35
      ctx.lineWidth = 1
      ctx.strokeRect(cellX + 0.5, cellY + 0.5, cell - 1, cell - 1)
      ctx.globalAlpha = 1
      continue
    }

    const item = itemById(project, entry.id)
    if (!item) continue
    const active = index === state.bagIndex

    ctx.fillStyle = active ? 'rgba(20, 20, 31, 0.16)' : 'rgba(20, 20, 31, 0.06)'
    ctx.fillRect(cellX, cellY, cell, cell)
    ctx.strokeStyle = active ? look.speaker : look.border
    ctx.lineWidth = active ? 2 : 1
    ctx.strokeRect(cellX + 0.5, cellY + 0.5, cell - 1, cell - 1)
    ctx.globalAlpha = item.pocket === 'quest' ? 1 : 0.95
    ctx.drawImage(itemImage(item.icon), cellX + 5, cellY + 4, 16, 16)
    ctx.globalAlpha = 1
    if (item.pocket === 'quest') {
      // The same gold the list uses for the things of the story.
      ctx.fillStyle = PALETTE.gold
      ctx.fillRect(cellX + 3, cellY + cell - 5, cell - 6, 2)
    }
    if (entry.count > 1) {
      useText(ctx, project, 9)
      ctx.fillStyle = look.body
      ctx.textAlign = 'right'
      writeText(ctx, String(entry.count), cellX + cell - 3, cellY + cell - 10)
      ctx.textAlign = 'left'
    }
  }
}

/** Hearts, in the top left corner, in real pixels so they stay crisp. */
/**
 * A heart, drawn pixel by pixel like every other asset of the game: the shape
 * is a 7x6 grid, scaled to fit. A full heart is red, an empty one is a dark
 * outline, so the two read at a glance even in a small window.
 */
const HEART_PIXELS = [
  '0110110',
  '1111111',
  '1111111',
  '1111111',
  '0111110',
  '0011100'
]

function drawHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  full: boolean,
  /** The colour of an empty heart: it has to read on the bar it lies on. */
  ink: string = PALETTE.ink
): void {
  const scale = size / 7
  for (let row = 0; row < HEART_PIXELS.length; row++) {
    for (let col = 0; col < HEART_PIXELS[row].length; col++) {
      if (HEART_PIXELS[row][col] !== '1') continue
      const edge =
        row === 0 ||
        row === HEART_PIXELS.length - 1 ||
        col === 0 ||
        col === 6 ||
        (HEART_PIXELS[row + 1] && HEART_PIXELS[row + 1][col] === '0') ||
        (HEART_PIXELS[row - 1] && HEART_PIXELS[row - 1][col] === '0') ||
        HEART_PIXELS[row][col + 1] === '0' ||
        HEART_PIXELS[row][col - 1] === '0'
      // A full heart is solid red; an empty one keeps only the outline.
      ctx.fillStyle = full ? PALETTE.roof : ink
      if (full || edge) {
        ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), Math.ceil(scale), Math.ceil(scale))
      }
    }
  }
}

/**
 * A book with a star: there is something new in the journal.
 *
 * The whole drawing is a grid of twelve by twelve pixels, painted as whole
 * rectangles like the heart and every other asset of the game, so it stays
 * crisp at any zoom and needs nothing loaded. At twelve pixels a pixel is a
 * pixel: the book is a rectangle with a spine and two lines of page, and the
 * star is a four-pointed plus on the corner that cannot be mistaken for a part
 * of the book. The four inks are the ones the box of the world already uses —
 * the cover and the pages from `body`, the spine and the edge from `border`,
 * the lines from `fill` — and the star is the gold of the errands, because the
 * badge is news and not a piece of the frame.
 */
const BOOK_STAR_PIXELS = [
  '..........s.',
  '.........sss',
  '..........s.',
  '.ooooooooo..',
  '.oobbbbbbo..',
  '.oobbbbbbo..',
  '.oobpppppo..',
  '.oobbbbbbo..',
  '.oobbbbbbo..',
  '.oobpppppo..',
  '.oobbbbbbo..',
  '.ooooooooo..'
]

function drawBookStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  look: BoxLook
): void {
  const scale = size / BOOK_STAR_PIXELS.length
  const inks: Record<string, string> = {
    o: look.border,
    b: look.body,
    p: look.fill,
    s: PALETTE.gold
  }
  for (let row = 0; row < BOOK_STAR_PIXELS.length; row++) {
    for (let col = 0; col < BOOK_STAR_PIXELS[row].length; col++) {
      const cell = BOOK_STAR_PIXELS[row][col]
      const ink = inks[cell]
      if (!ink) continue
      ctx.fillStyle = ink
      ctx.fillRect(
        Math.round(x + col * scale),
        Math.round(y + row * scale),
        Math.ceil(scale),
        Math.ceil(scale)
      )
    }
  }
}

/**
 * The strip the hearts live in: one tile at the top of the window, painted in
 * the colours of the boxes. It is not part of the world, so the world is drawn
 * under it, and the health of the hero never lies over the map.
 */
export const HUD_BAR = TILE_SIZE

/**
 * How tall the bar is for a world: nothing while the rules hide the hearts and
 * nothing would ever light the badge. A bar that appeared with the first unread
 * page would move the world under the player, so the strip is there as soon as
 * the badge is a thing this world can show.
 */
export function hudBar(project: Project): number {
  if (project.rules.health === 'hearts') return HUD_BAR
  return project.journal.enabled && project.journal.badge ? HUD_BAR : 0
}

/**
 * The room a box of words may use.
 *
 * Inside the frame, under the strip of the hearts when the world shows them, and
 * never a pixel nearer an edge than the margin it is given. Every box that
 * writes something is measured against it, so no box can sit behind the bar or
 * hang off the bottom of the screen, however long the text it was handed.
 */
export interface FreeArea {
  /** The top left corner a box may start at, and the room it has. */
  x: number
  y: number
  w: number
  h: number
  /** The first and the last row a box may reach: the top is under the bar. */
  top: number
  bottom: number
}

/** Measures the free area of a frame, in the frame's own pixels. */
export function freeArea(
  project: Project,
  width: number,
  height: number,
  margin = 8
): FreeArea {
  const edge = Math.max(0, margin)
  // The bar is part of the frame and not of the room: a box that started under
  // it would be read through the hearts.
  const top = Math.min(Math.max(0, height), hudBar(project) + edge)
  const bottom = Math.max(top, height - edge)
  const left = Math.min(Math.max(0, width), edge)
  const right = Math.max(left, width - edge)
  return { x: left, y: top, w: right - left, h: bottom - top, top, bottom }
}

function drawHudBar(
  ctx: CanvasRenderingContext2D,
  project: Project,
  width: number,
  height: number
): void {
  const look = boxLook(project)
  ctx.fillStyle = look.fill
  ctx.fillRect(0, 0, width, height)
  // A line under it, so the strip reads as a bar and not as a hole in the map.
  ctx.fillStyle = look.border
  ctx.fillRect(0, height - 1, width, 1)
}

/**
 * The top strip: the hearts on the left, the badge of the journal on the right.
 * The two never touch — a heart is `size + gap` wide and the badge keeps six
 * pixels from the edge — so a world with many hearts never draws one over the
 * other, and the badge is left out rather than squeezed when the strip is too
 * narrow for both.
 */
function drawHud(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  if (height <= 0) return
  const look = boxLook(project)
  const size = 12
  const gap = 4
  const y = Math.round((height - size) / 2)
  if (project.rules.health === 'hearts') {
    const total = project.rules.hearts
    for (let i = 0; i < total; i++) {
      drawHeart(ctx, 6 + i * (size + gap), y, size, i < state.hp, look.body)
    }
  }
  if (!journalHasNews(state, project)) return
  // The right end of the strip, and never over a heart: the hearts are the left
  // end and the badge is the right one, as far apart as the frame allows.
  const badgeX = width - size - 6
  const heartsEnd =
    project.rules.health === 'hearts'
      ? 6 + Math.max(0, project.rules.hearts) * (size + gap) - gap
      : 0
  if (badgeX < heartsEnd + 2) return
  drawBookStar(ctx, badgeX, y, size, look)
}

/** How a row of the game menu reads. */
function pauseLabel(choice: PauseChoice): string {
  if (choice === 'bag') return t('Bag')
  if (choice === 'journal') return t('Journal')
  if (choice === 'save') return t('Save game')
  if (choice === 'load') return t('Load a game')
  return t('Resume')
}

/** The hour and the day a save was written, in the fewest characters. */
function writtenAt(at: number): string {
  const date = new Date(at)
  const pad = (value: number): string => (value < 10 ? '0' : '') + value
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`
}

/**
 * The menu of the game: a panel on the side or the whole screen, as the world
 * chose. It is a list and a cursor, and nothing else.
 */
/**
 * The calendar and the energy of the day, as two short lines that fit a narrow
 * menu: "Spring 3" and "Energy 24/30". Nothing when the farm is off, because a
 * world without a farm has no days worth counting.
 */
export function farmLines(project: Project, state: GameState): string[] {
  const farm = farmOf(project)
  if (!farm.enabled) return []
  const season = seasonOf(project, state.day)
  const day = dayOfSeason(project, state.day)
  const lines = [farm.seasons ? `${t(SEASON_NAMES[season])} ${day}` : `${t('Day')} ${day}`]
  if (farm.energy > 0) lines.push(`${t('Energy')} ${state.energy}/${farm.energy}`)
  return lines
}

/** The friends the hero has made, when the world counts them: one line of the menu. */
export function friendsLines(project: Project, state: GameState): string[] {
  if (!friendshipRuns(project)) return []
  const count = friendsCount(state)
  return count > 0 ? [`${t('Friends')} ${count}`] : []
}

function drawPause(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.pause
  if (!run) return
  const look = boxLook(project)
  const labels = pauseEntries(state, project).map((choice) => pauseLabel(choice))
  const sidebar = project.menu.style === 'sidebar'
  const rowHeight = 20
  const pad = 8
  const lines = [...farmLines(project, state), ...friendsLines(project, state)]

  if (sidebar) {
    // The height of every band comes from the font, not from a number picked by
    // eye: a taller face, a bigger size or a longer clock used to put the lines
    // of the day on top of the title.
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    useText(ctx, project, 9)
    const titleLine = lineBox(ctx)
    useText(ctx, project, 8)
    const dayStep = lineBox(ctx) + 2
    const dayBlock = lines.length ? lines.length * dayStep + 4 : 0
    const header = 6 + titleLine + 6 + dayBlock
    const boxWidth = Math.min(width - pad * 2, 128)
    const boxHeight = header + labels.length * rowHeight + 8
    const x = pad
    const y = pad
    paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)
    useText(ctx, project, 9)
    ctx.fillStyle = look.speaker
    ctx.textAlign = 'center'
    writeText(ctx, t('Menu').toUpperCase(), x + boxWidth / 2, y + 6, boxWidth - 16)
    ctx.textAlign = 'left'
    if (lines.length > 0) {
      useText(ctx, project, 8)
      ctx.globalAlpha = 0.8
      ctx.fillStyle = look.body
      ctx.textAlign = 'center'
      lines.forEach((text, index) => {
        writeText(ctx, text, x + boxWidth / 2, y + 6 + titleLine + 6 + index * dayStep, boxWidth - 16)
      })
      ctx.textAlign = 'left'
      ctx.globalAlpha = 1
    }
    useText(ctx, project, 10)
    labels.forEach((label, index) => {
      const rowY = y + header + index * rowHeight
      if (index === run.index) {
        ctx.globalAlpha = 0.2
        ctx.fillStyle = look.speaker
        ctx.fillRect(x + 5, rowY - 2, boxWidth - 10, rowHeight - 4)
        ctx.globalAlpha = 1
        ctx.fillStyle = look.speaker
        ctx.beginPath()
        ctx.moveTo(x + 8, rowY + 1)
        ctx.lineTo(x + 13, rowY + 4)
        ctx.lineTo(x + 8, rowY + 7)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = index === run.index ? look.speaker : look.body
      writeText(ctx, label, x + 18, rowY, boxWidth - 36)
    })
    return
  }

  const x = pad
  const y = pad
  const boxWidth = width - pad * 2
  const boxHeight = height - pad * 2
  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  useText(ctx, project, 13)
  const titleLine = lineBox(ctx)
  ctx.fillStyle = look.speaker
  ctx.textAlign = 'center'
  writeText(ctx, t('Menu').toUpperCase(), x + boxWidth / 2, y + 10, boxWidth - 24)
  ctx.textAlign = 'left'
  useText(ctx, project, 9)
  const dayStep = lineBox(ctx) + 3
  const dayTop = y + 10 + titleLine + 6
  if (lines.length > 0) {
    ctx.globalAlpha = 0.8
    ctx.fillStyle = look.body
    ctx.textAlign = 'center'
    lines.forEach((text, index) => {
      writeText(ctx, text, x + boxWidth / 2, dayTop + index * dayStep, boxWidth - 24)
    })
    ctx.textAlign = 'left'
    ctx.globalAlpha = 1
  }
  const header = dayTop - y + lines.length * dayStep + 6
  const room = boxHeight - header - lineBox(ctx) - 16
  const step = Math.max(13, Math.min(24, labels.length > 0 ? room / labels.length : 24))
  labels.forEach((label, index) => {
    const rowY = y + header + index * step
    if (index === run.index) {
      ctx.globalAlpha = 0.18
      ctx.fillStyle = look.speaker
      ctx.fillRect(x + 8, rowY - 3, boxWidth - 16, 22)
      ctx.globalAlpha = 1
      ctx.fillStyle = look.speaker
      ctx.beginPath()
      ctx.moveTo(x + 12, rowY + 1)
      ctx.lineTo(x + 18, rowY + 6)
      ctx.lineTo(x + 12, rowY + 11)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = index === run.index ? look.speaker : look.body
    writeText(ctx, label, x + 26, rowY, boxWidth - 52)
  })
  useText(ctx, project, 9)
  ctx.globalAlpha = 0.75
  ctx.fillStyle = look.speaker
  writeText(ctx, t('Enter: choose · Esc: back'), x + 12, y + boxHeight - lineBox(ctx) - 8)
  ctx.globalAlpha = 1
}

/** The screen of the slots: three places to write, and a file. */
function drawPick(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.pick
  if (!run) return
  const look = boxLook(project)
  const rows = pickRows(state)
  const pad = 8
  const x = pad
  const y = pad
  const boxWidth = width - pad * 2
  const boxHeight = height - pad * 2
  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)

  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  useText(ctx, project, 12)
  ctx.fillStyle = look.speaker
  ctx.textAlign = 'center'
  writeText(
    ctx,
    run.mode === 'save' ? t('SAVE GAME') : t('LOAD A GAME'),
    x + boxWidth / 2,
    y + 8,
    boxWidth - 20
  )
  ctx.textAlign = 'left'

  const rowHeight = 26
  const top = y + 32
  const lines = rows.map((row) =>
    row.data
      ? `${t('Slot {n}', { n: row.slot + 1 })}  ${clockText(row.data.minutes)} · ${writtenAt(row.data.at)}`
      : t('Slot {n}: empty', { n: row.slot + 1 })
  )
  // The last row is the file, and it says which way it goes.
  lines.push(run.mode === 'save' ? t('Write a save file…') : t('Read a save file…'))

  lines.forEach((line, index) => {
    const rowY = top + index * rowHeight
    if (index === run.index) {
      ctx.globalAlpha = 0.18
      ctx.fillStyle = look.speaker
      ctx.fillRect(x + 6, rowY - 3, boxWidth - 12, rowHeight - 5)
      ctx.globalAlpha = 1
      ctx.fillStyle = look.speaker
      ctx.beginPath()
      ctx.moveTo(x + 9, rowY + 1)
      ctx.lineTo(x + 15, rowY + 6)
      ctx.lineTo(x + 9, rowY + 11)
      ctx.closePath()
      ctx.fill()
    }
    useText(ctx, project, 10)
    ctx.fillStyle = index === run.index ? look.speaker : look.body
    if (index === lines.length - 1) {
      ctx.globalAlpha = 0.85
      writeText(ctx, line, x + 22, rowY + 2, boxWidth - 44)
      ctx.globalAlpha = 1
      return
    }
    writeText(ctx, line, x + 22, rowY, boxWidth - 44)
  })

  useText(ctx, project, 9)
  ctx.globalAlpha = 0.75
  ctx.fillStyle = look.speaker
  writeText(ctx, t('Enter: choose · Esc: back'), x + 10, y + boxHeight - lineBox(ctx) - 8)
  ctx.globalAlpha = 1
}

/**
 * The name of the area, on a small card at the top of the screen.
 *
 * It is the one thing a player is told without asking: which place they have
 * just walked into. It brings its own panel, because words over a meadow are a
 * guess, and it fades out by itself so the picture comes back.
 */
function drawZoneCard(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  /** The strip the hearts live in, at the top: a card goes under it. */
  top = 0
): void {
  const card = state.zoneCard
  if (!card) return
  // The name of a place belongs to the world, not to a panel of words: while a
  // dialogue or a question is open the card is not drawn at all, so the two can
  // never overlap and the first line of the panel stays readable.
  if (state.dialogue || state.ask) return
  const look = boxLook(project)
  useText(ctx, project, 12)
  // The name of a place is written whole: the card is wider, or taller, never
  // shorter than the words it holds.
  const block = titleBlock(ctx, card.text, width - 34, 2)
  const inner = Math.min(blockWidth(ctx, block), width - 34)
  const boxWidth = Math.round(inner + 22)
  const boxHeight = block.height + 10
  const x = Math.round((width - boxWidth) / 2)
  const y = top + 7
  ctx.globalAlpha = Math.min(1, card.left / 0.35)
  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)
  ctx.fillStyle = look.body
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  drawBlock(ctx, block, x + boxWidth / 2, y + 5)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.globalAlpha = 1
}

/**
 * A short line in the middle of the top, for "you cannot swim" and friends.
 *
 * A message takes as many lines as it needs: the line of a shut door is written
 * by the maker and can be longer than the screen, and it reads wrapped inside a
 * box that fits, never on one line running off both edges. No line is ever
 * clipped horizontally, no box crosses the bar of the hearts, and a message
 * longer than the free area is read a page at a time, so nothing is left out.
 */
function drawNotice(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number,
  /** The strip the hearts live in, at the top: a message goes under it. */
  top = 0
): void {
  const notice = state.notice
  if (!notice) return
  const text = t(notice.text)
  useText(ctx, project, 14)
  const margin = 10
  const padding = 14
  const lineHeight = 18
  // The lines the message breaks into, each one narrower than the screen: a
  // word longer than a line is broken letter by letter, so nothing overflows.
  const lines = wrapLines(ctx, text, Math.max(24, width - (margin + padding) * 2))
  // The room the message may use: under the bar of the hearts, with the margin
  // every band keeps, and never a row of the bar itself.
  const free = freeArea(project, width, height, margin)
  // While the name of the area is up, the message goes under it instead of
  // through it.
  const y = Math.max(free.top, top + (state.zoneCard ? 40 : 14))
  // What does not fit in the room that is left is read a page at a time, the way
  // a dialogue is: a message that disappears is worse than one read twice.
  const paged = paginate(
    lines,
    Math.floor((free.bottom - y - 10) / lineHeight),
    notice.page ?? 0
  )
  // The engine reads these back: the message turns its own pages, and the action
  // key turns them faster.
  notice.pages = paged.pages
  notice.page = paged.page
  const shown = paged.lines
  // The box is as wide as the longest line, and never wider than the screen.
  const widest = shown.reduce((w, line) => Math.max(w, textWidth(ctx, line)), 0)
  const boxWidth = Math.min(width - margin * 2, Math.ceil(widest) + padding * 2)
  const boxHeight = shown.length * lineHeight + 10
  const x = Math.round((width - boxWidth) / 2)
  const fade = Math.min(1, notice.left / 0.4)
  ctx.globalAlpha = fade
  ctx.fillStyle = 'rgba(12, 14, 19, 0.9)'
  roundRect(ctx, x, y, boxWidth, boxHeight, 8)
  ctx.fill()
  ctx.strokeStyle = PALETTE.stoneDark
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = PALETTE.cream
  ctx.textBaseline = 'middle'
  shown.forEach((line, index) => {
    writeText(
      ctx,
      line,
      x + padding,
      y + 5 + index * lineHeight + lineHeight / 2,
      boxWidth - padding * 2
    )
  })
  ctx.textBaseline = 'top'
  ctx.globalAlpha = 1
}

/**
 * A card of words: the name of the game, a studio, a thank you. It brings its
 * own black background, because a logo over a meadow is a label and not a logo,
 * and it fades in and out on its own length, so a card of one second is a flash
 * and one of three is a title.
 */
function drawLogo(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.cutscene
  if (!run) return
  const step = run.flat[run.step]
  if (!step || step.kind !== 'logo') return

  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, width, height)

  const duration = Math.max(0.1, step.duration)
  const elapsed = Math.min(1, Math.max(0, run.elapsed / duration))
  // In for the first fifth, out for the last: never cut, never linger.
  const fade = Math.min(1, Math.min(elapsed, 1 - elapsed) / 0.2)
  ctx.globalAlpha = Math.max(0, fade)
  ctx.fillStyle = PALETTE.cream
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  useText(ctx, project, 30)
  // A title is not a label: it is written whole, in the biggest size that fits,
  // and the gold rule goes under the last line of it.
  const block = titleBlock(ctx, step.text, width - 60, 3)
  const blockTop = Math.round(height / 2 - block.height / 2 - 6)
  drawBlock(ctx, block, width / 2, blockTop)
  ctx.fillStyle = PALETTE.gold
  ctx.fillRect(width / 2 - 40, blockTop + block.height + 10, 80, 2)
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
}

/** Where a picture lands inside a frame, for each way of filling it. */
export function fitBox(
  fit: PictureFit,
  sourceWidth: number,
  sourceHeight: number,
  frameWidth: number,
  frameHeight: number
): { x: number; y: number; w: number; h: number } {
  const width = Math.max(1, sourceWidth)
  const height = Math.max(1, sourceHeight)
  if (fit === 'stretch') return { x: 0, y: 0, w: frameWidth, h: frameHeight }
  const scale =
    fit === 'cover'
      ? Math.max(frameWidth / width, frameHeight / height)
      : Math.min(frameWidth / width, frameHeight / height)
  const w = width * scale
  const h = height * scale
  return { x: (frameWidth - w) / 2, y: (frameHeight - h) / 2, w, h }
}

/**
 * A card made of a picture: a logo, a map, a thank you. Its own black
 * background, and the same fade in and out as a card of words, so the two can
 * sit next to each other in a scene without a seam. The pixels are never
 * smoothed: a one pixel line stays one pixel.
 */
function drawPicture(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.cutscene
  if (!run) return
  const step = run.flat[run.step]
  if (!step || step.kind !== 'picture') return

  coverScreen(ctx)
  const picture = findPicture(project, step.pictureId)
  const image = picture ? pictureImage(picture) : null
  if (!picture || !image) return

  const duration = Math.max(0.1, step.duration)
  const elapsed = Math.min(1, Math.max(0, run.elapsed / duration))
  const fade = Math.min(1, Math.min(elapsed, 1 - elapsed) / 0.2)
  const box = fitBox(step.fit, picture.width, picture.height, width, height)

  ctx.save()
  // A picture that fills the frame crops its edges, and only its edges.
  if (step.fit === 'cover') {
    ctx.beginPath()
    ctx.rect(0, 0, width, height)
    ctx.clip()
  }
  ctx.globalAlpha = Math.max(0, fade)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(image, box.x, box.y, box.w, box.h)
  ctx.restore()
  ctx.globalAlpha = 1
}

/** The words and the swatch a row of the maker of heroes shows. */
function creatorRow(
  row: CreatorRow,
  doll: Doll
): { label: string; value: string; swatch?: string } {
  if (row === 'body') return { label: t('Body'), value: bodyShort(doll.body) }
  if (row === 'skin')
    return { label: t('Skin'), value: t('Skin {n}', { n: doll.skin + 1 }), swatch: SKINS[doll.skin] }
  if (row === 'hair') return { label: t('Hair'), value: hairName(doll.hair) }
  if (row === 'hairColour')
    return {
      label: t('Hair colour'),
      value: t('Colour {n}', { n: doll.hairColour + 1 }),
      swatch: HAIRS[doll.hairColour]
    }
  if (row === 'top') return { label: t('On the body'), value: topName(doll.top) }
  if (row === 'topColour')
    return {
      label: t('Its colour'),
      value: t('Colour {n}', { n: doll.topColour + 1 }),
      swatch: CLOTH[doll.topColour]
    }
  if (row === 'bottom') return { label: t('On the legs'), value: bottomName(doll.bottom) }
  if (row === 'bottomColour')
    return {
      label: t('Its colour'),
      value: t('Colour {n}', { n: doll.bottomColour + 1 }),
      swatch: CLOTH[doll.bottomColour]
    }
  if (row === 'surprise') return { label: t('Surprise me'), value: t('Another one, at random') }
  return { label: t('Done'), value: t('Begin the story') }
}

/**
 * The maker of heroes: a game can open with the player choosing who walks into
 * the story. It is drawn in the world's own pixels, so it is the same screen on
 * every machine, and the recipe it leaves behind is the same a maker paints in
 * the editor.
 */
function drawCreator(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.creator
  if (!run) return
  coverScreen(ctx)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = PALETTE.cream
  useText(ctx, project, 12)
  ctx.textAlign = 'center'
  writeText(ctx, t('Who walks in this story?'), width / 2, 8, width - 20)
  ctx.textAlign = 'left'

  // The preview walks in place, so a choice can be seen from the side too.
  const frame = dollFrame(run.doll, 'down', Math.floor(state.clock * 6) % 3)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(frame, 12, 40, DOLL_WIDTH * 3, DOLL_HEIGHT * 3)

  const rows = CREATOR_ROWS.length
  const top = 30
  // The rows end well above the bar of hints the window draws over the bottom of
  // the picture: nothing of this screen may sit under it.
  const rowHeight = Math.min(16, Math.max(10, Math.floor((height - top - 40) / rows)))
  const left = 12 + DOLL_WIDTH * 3 + 10
  const labelWidth = Math.min(96, Math.floor((width - left - 16) * 0.45))
  useText(ctx, project, Math.max(7, Math.min(9, rowHeight - 4)))
  CREATOR_ROWS.forEach((row, index) => {
    const y = top + index * rowHeight
    const chosen = index === run.row
    if (chosen) {
      ctx.globalAlpha = 0.22
      ctx.fillStyle = PALETTE.gold
      ctx.fillRect(left - 4, y - 1, width - left - 6, rowHeight - 1)
      ctx.globalAlpha = 1
    }
    const words = creatorRow(row, run.doll)
    ctx.fillStyle = chosen ? PALETTE.white : PALETTE.stone
    writeText(ctx, words.label, left, y, labelWidth)
    ctx.fillStyle = chosen ? PALETTE.gold : PALETTE.cream
    const valueX = left + labelWidth + 6
    if (words.swatch) {
      ctx.fillStyle = words.swatch
      ctx.fillRect(valueX, y, 6, Math.max(4, rowHeight - 4))
      ctx.fillStyle = chosen ? PALETTE.gold : PALETTE.cream
      writeText(ctx, words.value, valueX + 10, y, width - valueX - 22)
    } else {
      writeText(ctx, words.value, valueX, y, width - valueX - 12)
    }
  })

  ctx.fillStyle = PALETTE.stone
  useText(ctx, project, 8)
  const hint =
    run.row >= rows - 2
      ? t('Enter: choose · Up and down: the other rows')
      : t('Left and right: the choice · Enter: the next row')
  writeText(ctx, hint, 10, height - 28, width - 20)
}

/**
 * The opening menu: the name of the game and its two doors, on black. Drawn in
 * world pixels like everything else that lies over the world, so it is the same
 * picture on every screen.
 */
function drawMenu(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  const run = state.menu
  if (!run) return
  coverScreen(ctx)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // A logo of your own, when there is one, takes the place of the typed name.
  const logo = findPicture(project, project.title.logoPictureId)
  const logoImage = logo ? pictureImage(logo) : null
  if (logo && logoImage) {
    const frameWidth = width - 80
    const frameHeight = Math.round(height * 0.34)
    const box = fitBox('contain', logo.width, logo.height, frameWidth, frameHeight)
    const left = width / 2 - frameWidth / 2
    const top = height * 0.3 - frameHeight / 2
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(logoImage, left + box.x, top + box.y, box.w, box.h)
  } else {
    ctx.fillStyle = PALETTE.cream
    useText(ctx, project, 28)
    writeText(ctx, project.name, width / 2, height * 0.3, width - 60)
  }
  ctx.fillStyle = PALETTE.gold
  // Right under the name, not floating over the first entry of the menu.
  ctx.fillRect(width / 2 - 60, Math.round(height * 0.3) + 24, 120, 2)

  const entries: MenuChoice[] = menuEntries(state)
  useText(ctx, project, 17)
  entries.forEach((choice, index) => {
    const y = height * 0.5 + index * 28
    const label =
      choice === 'continue' ? t('Continue') : choice === 'load' ? t('Load a save') : t('New game')
    const chosen = index === run.index
    ctx.fillStyle = chosen ? PALETTE.white : PALETTE.stone
    writeText(ctx, label, width / 2, y)
    if (!chosen) return
    // A cursor in blocks, like everything else in this app.
    const labelWidth = textWidth(ctx, label)
    const x = width / 2 - labelWidth / 2 - 16
    ctx.fillStyle = PALETTE.gold
    ctx.beginPath()
    ctx.moveTo(x, y - 6)
    ctx.lineTo(x, y + 6)
    ctx.lineTo(x + 9, y)
    ctx.closePath()
    ctx.fill()
  })

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
}

/**
 * Which door of the menu a tap landed on, or null when it landed nowhere: the
 * one thing a phone can do with a menu, since it has no arrow keys.
 */
export function menuHitTest(
  state: GameState,
  options: { cols: number; rows: number },
  x: number,
  y: number
): MenuChoice | null {
  const run = state.menu
  if (!run) return null
  const height = options.rows * TILE_SIZE
  const width = options.cols * TILE_SIZE
  const entries = menuEntries(state)
  for (let index = 0; index < entries.length; index++) {
    const lineY = height * 0.5 + index * 28
    if (Math.abs(y - lineY) > 16) continue
    // A generous half of the screen: aiming at a word with a thumb is not a
    // game of skill.
    if (Math.abs(x - width / 2) > width / 3) continue
    return entries[index]
  }
  return null
}

/**
 * Fades and wipes, drawn over everything and in the world's own pixels: a
 * curtain that only covered the map would leave a bar of daylight around a small
 * one. The frame is the canvas, so the frame's width and height cover it all,
 * and the card of a journey lands in the middle of the picture.
 */
function drawOverlay(
  ctx: CanvasRenderingContext2D,
  project: Project,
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
  ctx.fillStyle = paint.tone === 'white' ? paper : ink
  const cover = Math.min(1, paint.cover)
  // A fade thickens; every other shape grows with a hard edge instead, so a cut
  // reads as a cut and not as a blur.
  ctx.globalAlpha = paint.wipe === null ? cover : 1
  switch (paint.wipe) {
    case 'left':
      ctx.fillRect(0, 0, Math.round(width * cover), height)
      break
    case 'right':
      ctx.fillRect(Math.round(width * (1 - cover)), 0, Math.round(width * cover), height)
      break
    case 'up':
      ctx.fillRect(0, Math.round(height * (1 - cover)), width, Math.round(height * cover))
      break
    case 'down':
      ctx.fillRect(0, 0, width, Math.round(height * cover))
      break
    case 'pinwheel': {
      // Four arms sweeping round the middle at once, drawn in cells of four
      // pixels so the edges stay on the pixel grid.
      const cell = 4
      const halfW = width / 2
      const halfH = height / 2
      ctx.beginPath()
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          const angle = Math.atan2(y + cell / 2 - halfH, x + cell / 2 - halfW)
          const arm = (angle + Math.PI) / (Math.PI / 2)
          if (arm - Math.floor(arm) >= cover) continue
          ctx.rect(x, y, cell, cell)
        }
      }
      ctx.fill()
      break
    }
    case 'iris': {
      // A circle closing on the middle, row by row: the shape a ball makes.
      const cx = Math.round(width / 2)
      const cy = height / 2
      const radius = Math.hypot(width / 2, height / 2) * (1 - cover)
      for (let y = 0; y < height; y++) {
        const dy = y + 0.5 - cy
        if (Math.abs(dy) >= radius) {
          ctx.fillRect(0, y, width, 1)
          continue
        }
        const span = Math.sqrt(radius * radius - dy * dy)
        const left = Math.round(cx - span)
        const right = Math.round(cx + span)
        ctx.fillRect(0, y, left, 1)
        ctx.fillRect(right, y, width - right, 1)
      }
      break
    }
    case 'checker': {
      // A diagonal wave of cells: eight across, six down.
      const cols = 8
      const rows = 6
      for (let j = 0; j < rows; j++) {
        const y0 = Math.round((j * height) / rows)
        const y1 = Math.round(((j + 1) * height) / rows)
        for (let i = 0; i < cols; i++) {
          if ((i + j) / (cols + rows - 2) > cover) continue
          const x0 = Math.round((i * width) / cols)
          const x1 = Math.round(((i + 1) * width) / cols)
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
        }
      }
      break
    }
    case 'barn':
      // Two doors meeting in the middle.
      ctx.fillRect(0, 0, Math.round((width / 2) * cover), height)
      ctx.fillRect(width - Math.round((width / 2) * cover), 0, Math.round((width / 2) * cover), height)
      break
    case 'blinds': {
      // Eight slats, each closing from the top.
      const slats = 8
      for (let i = 0; i < slats; i++) {
        const y0 = Math.round((i * height) / slats)
        const y1 = Math.round(((i + 1) * height) / slats)
        ctx.fillRect(0, y0, width, Math.round((y1 - y0) * cover))
      }
      break
    }
    default:
      ctx.fillRect(0, 0, width, height)
      break
  }
  // The line of a journey, once the screen is properly black: it is the whole
  // scene a train can afford, so it has to be readable.
  const card = state.transition?.card
  if (card && paint.cover > 0.75) {
    ctx.globalAlpha = 1
    useText(ctx, project, 11)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = paint.tone === 'white' ? ink : paper
    writeText(ctx, card, width / 2, height / 2, width - 40)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
  }
  ctx.globalAlpha = 1
}

/**
 * The box behind a screen of its own. The fill is solid: a list has to be read,
 * not guessed at through the meadow behind it.
 */
function paintPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  look: BoxLook,
  fill: string
): void {
  ctx.fillStyle = fill
  if (look.radius > 0) {
    roundRect(ctx, x, y, width, height, look.radius)
    ctx.fill()
    ctx.strokeStyle = look.border
    ctx.lineWidth = look.line
    ctx.stroke()
    return
  }
  ctx.fillRect(x, y, width, height)
  ctx.strokeStyle = look.border
  ctx.lineWidth = look.line
  const half = look.line / 2
  ctx.strokeRect(x + half, y + half, width - look.line, height - look.line)
}

/**
 * The light of the hour, over the world and only over the world: it is drawn
 * inside the camera, so the black beyond the map stays black and the world stays
 * readable.
 *
 * It stops well short of dark: a game you cannot see is not atmospheric, it is
 * broken.
 */
function drawDaylight(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  view: View
): void {
  if (project.time.mode === 'off' || !project.time.tint) return
  const light = phaseLight(currentPhase(state))
  if (light.tone === 'none' || light.alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = light.alpha
  ctx.fillStyle = light.tone === 'night' ? PALETTE.ink : PALETTE.sand
  ctx.fillRect(
    view.x * TILE_SIZE,
    view.y * TILE_SIZE,
    view.cols * TILE_SIZE,
    view.rows * TILE_SIZE
  )
  ctx.restore()
}

/**
 * The journal: the errands taken on, the ones waiting to be closed, and the
 * ones behind. A page, not a puzzle.
 */
function drawJournal(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  if (!state.journalOpen) return
  const look = boxLook(project)
  const rows = journalEntries(state, project)
  // A page whose gate closed while the book was open takes its row with it: the
  // cursor is read inside the list that is there now, never past its end.
  const index = rows.length ? Math.min(state.journalIndex, rows.length - 1) : 0
  const chosen = rows[index] ?? null
  const pad = 8
  // The box is measured on the free area of the frame and not on the whole
  // picture: the strip at the top is the bar, and a page of the book read behind
  // it would be a page read through the hearts. In a world with no bar this is
  // the same box the journal always had.
  const free = freeArea(project, width, height, pad)
  const x = free.x
  const y = free.y
  const boxWidth = free.w
  const boxHeight = free.h

  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)

  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  // The hour, on its own line under the title: the journal is also where you look
  // to know whether it is late, and a clock written beside the title sat on the
  // title as soon as the face or the size was not the one it was tested with.
  const hour = project.time.mode !== 'off'
    ? `${clockText(state.minutes)}  ${t(PHASE_NAMES[currentPhase(state)])}`
    : ''
  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  ctx.textAlign = 'center'
  writeText(ctx, t('Journal').toUpperCase(), x + boxWidth / 2, y + 8, boxWidth - 24)
  const titleHeight = lineBox(ctx)
  ctx.textAlign = 'left'
  if (hour) {
    useText(ctx, project, 10)
    ctx.fillStyle = look.body
    ctx.textAlign = 'right'
    writeText(ctx, hour, x + boxWidth - 10, y + 8 + titleHeight + 2)
    ctx.textAlign = 'left'
  }

  // A page of the book is read on a screen of its own: the list gives way to
  // the text, the way a dialogue does.
  if (chosen?.kind === 'page' && state.journalPage >= 0) {
    drawJournalPage(
      ctx,
      project,
      state,
      chosen.page,
      look,
      x,
      y + 30 + (hour ? titleHeight + 4 : 0),
      boxWidth,
      y + boxHeight
    )
    return
  }

  // The chapter the story has got to, when the world has chapters: a line under
  // the title, and the errands below are the ones that belong to the run so far.
  useText(ctx, project, 9)
  let chapterHeight = 0
  const chapter = openChapter(state, project)
  if (chapter) {
    const number = project.chains.indexOf(chapter) + 1
    ctx.fillStyle = look.speaker
    ctx.textAlign = 'left'
    const line = t('Chapter {n}: {name}', { n: number, name: chapter.name })
    writeText(ctx, line, x + 10, y + 30 + (hour ? titleHeight + 4 : 0), boxWidth - 20)
    chapterHeight = lineBox(ctx) + 2
  }

  useText(ctx, project, 9)
  const rowHeight = 26
  const top = y + 30 + (hour ? titleHeight + 4 : 0) + chapterHeight
  const bottom = y + boxHeight - lineBox(ctx) - 14
  const visible = Math.max(2, Math.floor((bottom - top) / rowHeight))

  if (!rows.length) {
    useText(ctx, project, 11)
    ctx.fillStyle = look.body
    ctx.globalAlpha = 0.8
    writeText(ctx, t('Nothing to do yet.'), x + 12, top + 4)
    ctx.globalAlpha = 1
  } else {
    let first = 0
    if (rows.length > visible) {
      first = Math.min(Math.max(0, index - Math.floor(visible / 2)), rows.length - visible)
    }
    const last = Math.min(rows.length, first + visible)
    for (let at = first; at < last; at += 1) {
      const entry = rows[at]
      const rowY = top + (at - first) * rowHeight
      const lit = at === index
      if (lit) {
        ctx.globalAlpha = 0.18
        ctx.fillStyle = look.speaker
        ctx.fillRect(x + 6, rowY - 3, boxWidth - 12, rowHeight - 4)
        ctx.globalAlpha = 1
        ctx.fillStyle = look.speaker
        ctx.beginPath()
        ctx.moveTo(x + 9, rowY + 1)
        ctx.lineTo(x + 15, rowY + 5)
        ctx.lineTo(x + 9, rowY + 9)
        ctx.closePath()
        ctx.fill()
      }
      useText(ctx, project, 10)
      ctx.fillStyle = lit ? look.speaker : look.body
      writeText(ctx, fitText(ctx, entry.title, boxWidth - 90), x + 20, rowY)
      useText(ctx, project, 9)
      ctx.fillStyle = look.body
      ctx.globalAlpha = lit ? 1 : 0.75
      ctx.textAlign = 'right'
      // An errand says how far it has got; a page of the book says what it is,
      // because the row at its right has no state to tell.
      const mark =
        entry.kind === 'quest'
          ? t(JOURNAL_STATE_NAMES[state.quests[entry.quest.id] ?? 'offered'])
          : t('Page')
      writeText(ctx, mark, x + boxWidth - 10, rowY + 1)
      ctx.textAlign = 'left'
      ctx.globalAlpha = 1
      // Under the name: what kind of errand it is, or the first beat of the page,
      // which is the one line that says whether it is worth opening.
      useText(ctx, project, 9)
      ctx.globalAlpha = 0.7
      const under =
        entry.kind === 'quest'
          ? t(QUEST_KINDS[entry.quest.kind].name)
          : fitText(ctx, entry.page.lines[0]?.text ?? '', boxWidth - 40)
      writeText(ctx, under, x + 20, rowY + 12)
      ctx.globalAlpha = 1
    }
  }

  useText(ctx, project, 9)
  ctx.fillStyle = look.speaker
  ctx.globalAlpha = 0.8
  const footY = y + boxHeight - lineBox(ctx) - 7
  writeText(ctx, t('J: close'), x + 10, footY)
  ctx.globalAlpha = 1
  if (chosen?.kind === 'page') {
    ctx.globalAlpha = 0.8
    ctx.textAlign = 'right'
    writeText(ctx, t('Enter: read'), x + boxWidth - 10, footY)
    ctx.textAlign = 'left'
    ctx.globalAlpha = 1
  }
}

/**
 * One page of the book, on the box of the journal: the title of the page, then
 * its beats — who speaks, and what is said, wrapped the way a dialogue wraps —
 * as many as fit the room, the rest on the next page.
 *
 * The ceiling is the one every box of words has had since 0.139.0: the text
 * starts under the bar of the frame and stops above the footer, measured in
 * `lineBox` steps, and `paginate` decides where the page ends. A passage of a
 * book is longer than a screen and shorter than the box allows only by chance;
 * no line of it is ever drawn through the hearts, off the bottom, or thrown away.
 */
function drawJournalPage(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  page: JournalPage,
  look: BoxLook,
  x: number,
  top: number,
  boxWidth: number,
  boxBottom: number
): void {
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  // The title goes to the next line instead of ending in dots: a page that
  // begins cut is a page the maker never wrote whole. Three lines are the most
  // a title gets; the room of the beats is measured from wherever it ends.
  const titleRows = wrapLines(ctx, page.title, boxWidth - 24).slice(0, 3)
  const titleHeight = titleRows.length * lineBox(ctx)
  for (let at = 0; at < titleRows.length; at += 1) {
    writeText(ctx, titleRows[at], x + 12, top + at * lineBox(ctx))
  }

  // The room of the beats: from under the title to above the two lines of the
  // reader, measured with the face of the body so a page is always whole rows.
  useText(ctx, project, 10)
  const lineHeight = lineBox(ctx) + 3
  const bodyTop = top + titleHeight + 6
  useText(ctx, project, 9)
  const footHeight = lineBox(ctx) + 7
  const bodyBottom = boxBottom - footHeight - 2
  const room = Math.max(1, Math.floor((bodyBottom - bodyTop) / lineHeight))

  // One row per spoken line, one per wrapped line of text, and a breath between
  // two beats: the rows are what `paginate` counts, so a page can never end in
  // the middle of a name.
  useText(ctx, project, 10)
  const shown: { who: string; text: string }[] = []
  for (const line of page.lines) {
    if (line.who) shown.push({ who: line.who, text: '' })
    for (const text of wrapLines(ctx, line.text, boxWidth - 24)) {
      shown.push({ who: '', text })
    }
    shown.push({ who: '', text: '' })
  }
  shown.pop()
  const paged = paginate(shown.map((row) => row.text), room, state.journalPage)
  // The page number is the one the screen really shows: a count that shrank
  // under the player's finger must not leave an empty box.
  state.journalPage = paged.page
  const first = paged.page * paged.room
  const pageRows = shown.slice(first, first + paged.room)
  for (let at = 0; at < pageRows.length; at += 1) {
    const row = pageRows[at]
    const rowY = bodyTop + at * lineHeight
    if (row.who) {
      useText(ctx, project, 9)
      ctx.fillStyle = look.speaker
      writeText(ctx, fitText(ctx, row.who, boxWidth - 24), x + 12, rowY + 1)
      continue
    }
    useText(ctx, project, 10)
    ctx.fillStyle = look.body
    writeText(ctx, row.text, x + 12, rowY, boxWidth - 24)
  }

  useText(ctx, project, 9)
  ctx.fillStyle = look.speaker
  ctx.globalAlpha = 0.8
  const footY = boxBottom - lineBox(ctx) - 7
  writeText(ctx, t('Esc: back · J: close'), x + 10, footY)
  ctx.textAlign = 'right'
  writeText(ctx, `${paged.page + 1}/${paged.pages}`, x + boxWidth - 10, footY)
  ctx.textAlign = 'left'
  ctx.globalAlpha = 1
}

/**
 * The album of the characters: one card at a time, on the box of the journal and
 * in the same letters, because it is read the same way — a page, not a list.
 *
 * A card is a portrait on the left and the words on the right: the name, the line
 * that says who they are, and the lines the story unlocked. Somebody the hero has
 * not met is a grey question mark with no name: a book of everybody says how many
 * are still to come, and says nothing about who they are.
 */
function drawDossier(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number
): void {
  if (!state.dossierOpen) return
  const look = boxLook(project)
  const pad = 8
  const x = pad
  const y = pad
  const boxWidth = width - pad * 2
  const boxHeight = height - pad * 2

  paintPanel(ctx, x, y, boxWidth, boxHeight, look, look.fill)

  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  ctx.textAlign = 'center'
  writeText(ctx, t('Album').toUpperCase(), x + boxWidth / 2, y + 8, boxWidth - 24)
  ctx.textAlign = 'left'

  const cards = dossierCards(state, project)
  useText(ctx, project, 9)
  const small = lineBox(ctx)
  const footerY = y + boxHeight - small - 7
  const top = y + 30
  const bottom = footerY - 6

  if (!cards.length) {
    // A world of furniture and beasts has nobody to introduce, and says so.
    useText(ctx, project, 11)
    ctx.fillStyle = look.body
    ctx.globalAlpha = 0.8
    writeText(ctx, t('Nobody yet.'), x + 12, top + 4)
    ctx.globalAlpha = 1
    useText(ctx, project, 9)
    writeText(ctx, t('C: close'), x + 10, footerY, boxWidth / 2)
    return
  }

  const index = Math.min(Math.max(0, state.dossierIndex), cards.length - 1)
  const card = cards[index]
  // The portrait is at most 64 pixels of the world — the size a bust of a
  // portable was drawn at — and smaller when the window has less room.
  const portrait = Math.max(24, Math.min(64, bottom - top))
  const frameX = x + 10
  drawPortrait(ctx, project, card, look, frameX, top, portrait)

  const wordsX = frameX + portrait + 10
  const wordsWidth = Math.max(24, x + boxWidth - 10 - wordsX)

  // The name goes on two lines at most, and it wraps: a person with a long name
  // is not cut in the middle of a word, because a card that says "Il misterios"
  // is a card that reads broken.
  useText(ctx, project, 11)
  ctx.fillStyle = card.met ? look.speaker : look.body
  let lineY = top
  for (const one of noteLines(ctx, card.name, wordsWidth, 2)) {
    if (lineY + lineBox(ctx) > bottom) break
    writeText(ctx, fitText(ctx, one, wordsWidth), wordsX, lineY)
    lineY += lineBox(ctx) + 1
  }
  lineY += 2

  useText(ctx, project, 9)
  const line = lineBox(ctx)
  if (card.note) {
    // Two lines of the box and not one more: a note that runs long is cut where
    // the frame ends, because the card is a card and not a scroll.
    for (const one of noteLines(ctx, card.note, wordsWidth, NOTE_LINES)) {
      if (lineY + line > bottom) break
      ctx.fillStyle = look.body
      writeText(ctx, fitText(ctx, one, wordsWidth), wordsX, lineY)
      lineY += line
    }
    lineY += 3
  }
  // The lines the story has unlocked so far, in the order they were written.
  // Each one wraps like the note does: cutting it to the width of the frame
  // lost the end of the sentence, which is the part that matters.
  for (const one of card.notes) {
    useText(ctx, project, 9)
    ctx.fillStyle = look.body
    ctx.globalAlpha = 0.85
    for (const wrapped of noteLines(ctx, one, wordsWidth, 2)) {
      if (lineY + line > bottom) break
      writeText(ctx, fitText(ctx, wrapped, wordsWidth), wordsX, lineY)
      lineY += line + 1
    }
    ctx.globalAlpha = 1
  }

  // Which card, of how many: the only way to know the book has more in it.
  useText(ctx, project, 9)
  ctx.fillStyle = look.speaker
  ctx.globalAlpha = 0.8
  writeText(ctx, t('C: close'), x + 10, footerY, boxWidth / 2)
  ctx.textAlign = 'right'
  writeText(ctx, `${index + 1}/${cards.length}`, x + boxWidth - 10, footerY, boxWidth / 2)
  ctx.textAlign = 'left'
  ctx.globalAlpha = 1
}

/**
 * The face of a card: the portrait the world gave it, and the person drawn big
 * when it has none. Both in whole pixels and never smoothed, in a frame of the
 * box's own dark, so a light picture still has an edge.
 */
function drawPortrait(
  ctx: CanvasRenderingContext2D,
  project: Project,
  card: DossierCard,
  look: BoxLook,
  x: number,
  y: number,
  size: number
): void {
  ctx.fillStyle = look.border
  ctx.fillRect(x, y, size, size)
  ctx.imageSmoothingEnabled = false

  if (!card.met) {
    // A grey question mark: where a card stands is not a spoiler.
    useText(ctx, project, Math.max(12, Math.round(size / 2.6)))
    ctx.fillStyle = look.fill
    ctx.globalAlpha = 0.55
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    writeText(ctx, '?', x + size / 2, y + size / 2)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.globalAlpha = 1
    return
  }

  // The rim is two pixels: inside it, the picture is the whole story.
  const inner = Math.max(8, size - 4)
  const picture = findPicture(project, card.portraitPictureId)
  const image = picture ? pictureImage(picture) : null
  if (picture && image) {
    const box = fitBox('contain', picture.width, picture.height, inner, inner)
    ctx.drawImage(image, x + 2 + box.x, y + 2 + box.y, box.w, box.h)
    return
  }
  // No portrait: the person, big. A whole zoom, so not a pixel of the drawing is
  // invented, and the feet on the floor of the frame.
  const sprite = spriteSizeOf(project, card.who)
  const zoom = Math.max(1, Math.floor(Math.min(inner / sprite.w, inner / sprite.h)))
  const w = sprite.w * zoom
  const h = sprite.h * zoom
  const left = x + 2 + Math.round((inner - w) / 2)
  const floor = y + 2 + Math.round((inner - h) / 2) + h
  drawCharacterSprite(ctx, project, card.who, {
    direction: 'down',
    step: 0,
    x: left + w / 2,
    y: floor,
    scale: zoom,
    shadow: false
  })
}

/** How big the drawing of a person is, in the pixels of the world. */
function spriteSizeOf(project: Project, who: Character): { w: number; h: number } {
  const sheet = who.sheetId ? findSheet(project, who.sheetId) : null
  if (sheet) {
    const box = frameBox(shapeFor(sheet.kind), 0, 0)
    return { w: box.w, h: box.h }
  }
  if (who.doll) return { w: DOLL_WIDTH, h: DOLL_HEIGHT }
  return { w: ART_TILE, h: CHARACTER_HEIGHT }
}

/**
 * The words of a note, on at most `maxLines` lines. A note is cut, never drawn
 * over the box: what does not fit the frame was written too long, and the card
 * still has to be readable.
 */
function noteLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const mark = textMarks.get(ctx)
  const scale = mark && PIXEL_FACES.has(mark.project.style.font)
    ? pixelScaleFor(mark.size)
    : 1
  return wrapAt(ctx, text, maxWidth, scale).slice(0, maxLines)
}

/** A name that would run into the word on the right, cut to fit. */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (textWidth(ctx, text) <= maxWidth) return text
  let cut = text
  while (cut.length > 1 && textWidth(ctx, cut) > maxWidth) cut = cut.slice(0, -1)
  return cut.trimEnd()
}

/**
 * Draws one frame of the game. The canvas is sized by the caller with
 * sceneWidth/sceneHeight; this fills it completely.
 */
/**
 * The small canvas the frame is drawn on when a finish is on: the world's own
 * size, so the dithering works on pixels and not on a screen. One canvas is
 * enough for the whole program, because the frame is drawn in one place.
 */
let finishSurface: HTMLCanvasElement | null = null

function finishCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (!finishSurface) finishSurface = document.createElement('canvas')
  if (finishSurface.width !== width || finishSurface.height !== height) {
    finishSurface.width = width
    finishSurface.height = height
  }
  return finishSurface
}

/**
 * The battle screen: a stage of sky and grass, the foe up right and the hero down
 * left, two boxes with the hit points, the log of the fight and the menu of
 * moves. Everything is in the world's pixels, like every other screen.
 */
function drawFight(
  ctx: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  width: number,
  height: number,
  now: number
): void {
  const fight = state.fight as Fight
  const look = boxLook(project)
  // The bars and the levels come from the Gen-1 battle in turns, and from the
  // mark of the minigame in the cursor fight.
  const battle = fight.battle
  const mark = fight.mark
  const foeHp = battle ? battle.foe.hp : (mark?.foeHp ?? 0)
  const foeMax = battle ? battle.foe.maxHp : (mark?.foeMax ?? 1)
  const heroHp = battle ? battle.player.hp : (mark?.heroHp ?? 0)
  const heroMax = battle ? battle.player.maxHp : (mark?.heroMax ?? 1)
  const heroHeart = battle ? false : (mark?.heroHeart ?? false)
  const foeLevel = battle ? battle.foe.level : 3 + fight.turn
  const foeStatus = battle?.foe.status ?? null
  const heroStatus = battle?.player.status ?? null
  // The step follows the game clock, not the wall clock: while a hit-stop
  // freezes the world, the sprites freeze with it.
  const step = Math.floor(state.clock / 0.25) % 3
  // The one who was hit shakes by a pixel while the hit-stop lasts.
  const jolt = state.hitStop.left > 0 ? (Math.floor(now / 33) % 2 === 0 ? 1 : -1) : 0

  // The stage: sky above, grass below, both flat colours of the palette.
  ctx.fillStyle = PALETTE.waterLit
  ctx.fillRect(0, 0, width, Math.round(height * 0.62))
  ctx.fillStyle = PALETTE.grass
  ctx.fillRect(0, Math.round(height * 0.62), width, height - Math.round(height * 0.62))

  // The foe, big, on the right, looking at the hero. It is drawn from its own
  // card, the same card the overworld draws, so a named character fights
  // looking like themselves; a wild beast has no card and keeps its kind.
  const foeCard = fight.foeId === 'wild' ? null : cardById(project, fight.foeId)
  const foeFrame = foeCard
    ? spriteFrameOf(project, foeCard, 'left', step)
    : wholeFrame(characterImage(fight.foeKind, 'left', step))
  const foeSize = 3
  const foeX = Math.round(width * 0.62) + (state.hitStop.who === 'foe' ? jolt : 0)
  const foeY = Math.round(height * 0.34)
  ctx.drawImage(
    foeFrame.image,
    foeFrame.x,
    foeFrame.y,
    foeFrame.w,
    foeFrame.h,
    foeX,
    foeY,
    foeFrame.w * foeSize,
    foeFrame.h * foeSize
  )
  // The hero, big, on the left, looking back: the body the player is walking
  // as, drawn from the same card the overworld draws. lookOf decides which
  // card that is, exactly as it does on the map: the sheet of the body when
  // the card has one, its doll otherwise, and the maker's hero doll only when
  // the body really is the maker's hero.
  const body = heroCard(project, state.heroId)
  const heroFrame = body
    ? spriteFrameOf(project, lookOf(body, state, true), 'right', step)
    : state.heroDoll
      ? wholeFrame(dollFrame(state.heroDoll, 'right', step))
      : wholeFrame(characterImage('hero', 'right', step))
  const heroX = Math.round(width * 0.12) + (state.hitStop.who === 'hero' ? jolt : 0)
  const heroY = Math.round(height * 0.62) - heroFrame.h * foeSize
  ctx.drawImage(
    heroFrame.image,
    heroFrame.x,
    heroFrame.y,
    heroFrame.w,
    heroFrame.h,
    heroX,
    heroY,
    heroFrame.w * foeSize,
    heroFrame.h * foeSize
  )

  // The foe's card, top left: name, level, and the bar of hit points.
  paintPanel(ctx, 8, 8, Math.round(width * 0.42), 46, look, look.fill)
  useText(ctx, project, 11)
  ctx.textBaseline = 'top'
  ctx.fillStyle = look.speaker
  writeText(ctx, fight.foeName.toUpperCase(), 16, 14)
  ctx.fillStyle = look.body
  useText(ctx, project, 9)
  writeText(
    ctx,
    t('Lv {n}', { n: String(foeLevel) }) + (foeStatus ? ` ${foeStatus}` : ''),
    16,
    32
  )
  drawHpBar(ctx, look, Math.round(width * 0.42) - 78, 30, 62, foeHp, foeMax)

  // The hero's card, over the grass, right: the bar and the number of points.
  paintPanel(ctx, Math.round(width * 0.5), Math.round(height * 0.5), Math.round(width * 0.48), 52, look, look.fill)
  useText(ctx, project, 11)
  ctx.fillStyle = look.speaker
  writeText(ctx, fight.heroName.toUpperCase(), Math.round(width * 0.5) + 8, Math.round(height * 0.5) + 6)
  useText(ctx, project, 9)
  ctx.fillStyle = look.body
  writeText(ctx, t('HP'), Math.round(width * 0.5) + 8, Math.round(height * 0.5) + 26)
  if (heroHeart) {
    // Hearts, not a number: the same hearts the world shows, in the hero's card.
    const size = 12
    const gap = 4
    for (let i = 0; i < heroMax; i++) {
      drawHeart(
        ctx,
        Math.round(width * 0.5) + 30 + i * (size + gap),
        Math.round(height * 0.5) + 24,
        size,
        i < heroHp
      )
    }
  } else {
    drawHpBar(
      ctx,
      look,
      Math.round(width * 0.5) + 30,
      Math.round(height * 0.5) + 26,
      62,
      heroHp,
      heroMax
    )
    writeText(
      ctx,
      `${heroHp}/${heroMax}` + (heroStatus ? ` ${heroStatus}` : ''),
      Math.round(width * 0.5) + 100,
      Math.round(height * 0.5) + 26
    )
  }

  // The bottom half is the two boxes of the menu: the log on the left, the moves
  // on the right, like the games of that era.
  const bottom = Math.round(height * 0.66)
  const boxH = height - bottom - 8
  const logW = Math.round(width * 0.5) - 12
  paintPanel(ctx, 8, bottom, logW, boxH, look, look.fill)
  useText(ctx, project, 10)
  ctx.fillStyle = look.body
  const rowH = lineBox(ctx)
  // A long line folds: a hit and its note are two sentences, and neither runs
  // under the edge of the box. A folded line keeps a little air under the line
  // above it, or the two read as one.
  const logStep = rowH + 2
  const logRows = Math.max(1, Math.floor((boxH - 12) / logStep))
  const lines = fight.log
    .flatMap((line) => wrapLines(ctx, line, logW - 16))
    .slice(-logRows)
  lines.forEach((line, index) => writeText(ctx, line, 16, bottom + 8 + index * logStep))

  paintPanel(ctx, Math.round(width * 0.5), bottom, Math.round(width * 0.5) - 8, boxH, look, look.fill)
  useText(ctx, project, 10)
  ctx.fillStyle = look.speaker
  writeText(
    ctx,
    fight.phase ? t('…') : fight.mode === 'cursor' ? t('Press on the mark.') : t('What will you do?'),
    Math.round(width * 0.5) + 8,
    bottom + 7
  )
  if (fight.mode === 'cursor') {
    // The first person bar: the window sits in the middle, the mark crosses it,
    // and one press is the whole turn.
    const barX = Math.round(width * 0.5) + 8
    const barW = Math.round(width * 0.5) - 24
    const barY = bottom + 26
    ctx.fillStyle = look.border
    ctx.fillRect(barX, barY, barW, 12)
    ctx.fillStyle = look.fill
    ctx.fillRect(barX + 2, barY + 2, barW - 4, 8)
    // The window: where a press lands, gold against the dark of the bar.
    const windowX = barX + Math.round(barW * (CURSOR_MIDDLE - CURSOR_ZONE))
    const windowW = Math.max(2, Math.round(barW * CURSOR_ZONE * 2))
    ctx.fillStyle = PALETTE.gold
    ctx.fillRect(windowX, barY + 2, windowW, 8)
    // The middle of the window, a thin line: the clean hit.
    ctx.fillStyle = PALETTE.woodDark
    ctx.fillRect(windowX + Math.round(windowW / 2), barY + 2, 1, 8)
    // The mark itself, a white needle with a dark edge, so it reads on the gold
    // and on the dark alike.
    if (!fight.phase) {
      const markX = barX + Math.round(barW * cursorAt(fight))
      ctx.fillStyle = PALETTE.ink
      ctx.fillRect(markX - 2, barY - 4, 4, 20)
      ctx.fillStyle = PALETTE.white
      ctx.fillRect(markX - 1, barY - 3, 2, 18)
    }
    useText(ctx, project, 8)
    ctx.fillStyle = look.body
    ctx.globalAlpha = 0.85
    if (!fight.phase) {
      writeText(
        ctx,
        t('Aim for the middle.'),
        Math.round(width * 0.5) + 8,
        barY + 20,
        Math.round(width * 0.5) - 20
      )
    } else {
      writeText(
        ctx,
        t('Press a key to go on.'),
        Math.round(width * 0.5) + 8,
        barY + 20,
        Math.round(width * 0.5) - 20
      )
    }
    ctx.globalAlpha = 1
    return
  }
  if (!fight.phase) {
    const choices = fightChoices(fight)
    useText(ctx, project, 10)
    const rows = Math.max(1, Math.floor((boxH - 24) / rowH))
    choices.slice(0, rows).forEach((choice, index) => {
      const at = bottom + 22 + index * rowH
      if (index === fight.index) {
        ctx.fillStyle = look.speaker
        writeText(ctx, '>', Math.round(width * 0.5) + 8, at)
      }
      ctx.fillStyle = look.body
      writeText(ctx, choice, Math.round(width * 0.5) + 20, at)
    })
  }
}

/** A bar of hit points: green while it lasts, then amber, then red. */
function drawHpBar(
  ctx: CanvasRenderingContext2D,
  look: BoxLook,
  x: number,
  y: number,
  w: number,
  hp: number,
  max: number
): void {
  ctx.fillStyle = look.border
  ctx.fillRect(x - 1, y - 1, w + 2, 7)
  const ratio = max > 0 ? hp / max : 0
  ctx.fillStyle = ratio > 0.5 ? PALETTE.grass : ratio > 0.2 ? PALETTE.gold : PALETTE.roofDark
  ctx.fillRect(x, y, Math.round(w * Math.max(0, ratio)), 5)
}

export function drawScene(
  root: CanvasRenderingContext2D,
  project: Project,
  state: GameState,
  options: SceneOptions
): void {
  const finish = project.rules.finish ?? 'none'
  // La luce e il tempo della scena: due cose che si vedono sopra il disegno.
  const place = here(project)
  const noir = (place.look ?? 'none') === 'noir'
  // Marte è rosso: la tinta si dà alla mappa, e solo a lei.
  const mars = (place.look ?? 'none') === 'mars'
  // Quello che cade dal cielo: due disegni diversi, e la pioggia non è la neve
  // con un altro colore.
  const weather = place.weather ?? 'none'
  const worldWidth = options.cols * TILE_SIZE
  const worldHeight = options.rows * TILE_SIZE
  // Il bianco e nero è un filtro sui pixel, quindi la scena passa per la stessa
  // cartolina della finitura: disegnata alle sue misure, poi convertita.
  const small = finish === 'none' && !noir && !mars ? null : finishCanvas(worldWidth, worldHeight)
  const smallInk = small?.getContext('2d') ?? null
  // A finish is a post card: the whole frame is drawn at the world's size, and
  // only then is it put through the inks and stretched to the window.
  const finished = Boolean(smallInk)
  const ctx = smallInk ?? root
  const canvas = ctx.canvas
  const scale = finished ? 1 : options.scale

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  // The bar of the hearts, then the room that is left for the world under it.
  const bar = hudBar(project)
  if (bar > 0) drawHudBar(ctx, project, worldWidth, bar)
  const rowsForWorld = Math.max(1, options.rows - Math.round(bar / TILE_SIZE))

  const view = camera(state, project, options.cols, rowsForWorld)
  // When the world is smaller than the viewport, it sits in the middle.
  const offsetX = ((options.cols - view.cols) * TILE_SIZE) / 2
  // The bar of the hearts takes the top of the window: what is left is the room
  // the world is drawn in, and the world sits in the middle of it.
  const offsetY = bar + ((rowsForWorld - view.rows) * TILE_SIZE) / 2

  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  // One save for the whole world: the camera and the two cuts both end with it,
  // or every box of every screen would be drawn in camera coordinates.
  ctx.save()
  // The first cut is the window: nothing of the world is drawn over the bar of
  // the hearts, nor beside the frame when a map walks past its own edges.
  ctx.beginPath()
  ctx.rect(0, bar, worldWidth, worldHeight - bar)
  ctx.clip()
  // A shake moves the world, never the window.
  ctx.translate(
    offsetX - view.x * TILE_SIZE + state.screen.shakeX,
    offsetY - view.y * TILE_SIZE + state.screen.shakeY
  )
  // Nothing of the world is drawn past the edge of the map: the black beyond
  // the camera's window stays black, even when the window looks past the map.
  const map = here(project).map
  ctx.beginPath()
  ctx.rect(0, 0, map.cols * TILE_SIZE, map.rows * TILE_SIZE)
  ctx.clip()
  drawGround(ctx, project, state, view)
  drawPortals(ctx, project, view, options.now)
  drawCharacters(ctx, project, state, view)
  drawMelee(ctx, project, state)
  drawEdgeHints(ctx, project, state, options.now)
  // The hour goes over the world, under the boxes: night is darker, and that is
  // all it changes.
  drawDaylight(ctx, project, state, view)
  ctx.restore()

  // After the world, everything is drawn in the world's own pixels: the
  // transform is still the scale one, so a box of 320 units wide is the width of
  // the picture on every screen.
  if (state.fight) {
    drawFight(ctx, project, state, worldWidth, worldHeight, options.now)
    drawNotice(ctx, project, state, worldWidth, worldHeight, bar)
    return
  }
  drawDialogue(ctx, project, state, worldWidth, worldHeight, options.now)
  drawAsk(ctx, project, state, worldWidth, worldHeight)
  drawHud(ctx, project, state, worldWidth, bar)
  // The name of the area belongs to the world: the bag, the journal and the menu
  // are screens over it, and a card floating on top of them would be a pane of
  // glass in a window.
  // La tinta di Marte si dà qui: il mondo è disegnato, le caselle no. La barra
  // dei cuori sta sopra la prima riga e resta com'è.
  if (mars) {
    const frame = ctx.getImageData(0, 0, worldWidth, worldHeight)
    marsPixels(frame.data, worldWidth, worldHeight, bar)
    ctx.putImageData(frame, 0, 0)
  }
  drawZoneCard(ctx, project, state, worldWidth, bar)
  drawBag(ctx, project, state, worldWidth, worldHeight)
  drawJournal(ctx, project, state, worldWidth, worldHeight)
  drawDossier(ctx, project, state, worldWidth, worldHeight)
  drawNotice(ctx, project, state, worldWidth, worldHeight, bar)
  drawLogo(ctx, project, state, worldWidth, worldHeight)
  drawPicture(ctx, project, state, worldWidth, worldHeight)
  drawMenu(ctx, project, state, worldWidth, worldHeight)
  drawCreator(ctx, project, state, worldWidth, worldHeight)
  drawPause(ctx, project, state, worldWidth, worldHeight)
  // The slots are on top of the menu: they are what the menu just opened.
  drawPick(ctx, project, state, worldWidth, worldHeight)
  // The curtain is asked for in the world's own pixels, like every other
  // screen: the frame is exactly the canvas, so the black of a map smaller
  // than the frame is covered too.
  drawOverlay(ctx, project, state, worldWidth, worldHeight)

  if (smallInk && (finished || noir || mars)) {
    const frame = smallInk.getImageData(0, 0, worldWidth, worldHeight)
    if (finished) finishPixels(frame.data, worldWidth, worldHeight, finish)
    // Una scena può avere tutte e due: una finitura a pochi inchi, in grigio.
    if (noir) noirPixels(frame.data, worldWidth, worldHeight)
    smallInk.putImageData(frame, 0, 0)
    root.setTransform(1, 0, 0, 1, 0, 0)
    root.imageSmoothingEnabled = false
    root.drawImage(smallInk.canvas, 0, 0, root.canvas.width, root.canvas.height)
  }
  // Il tempo cade sopra ogni cosa: sul mondo, sulle caselle, sui titoli. È il
  // tempo della scena, non un oggetto della scena.
  if (weather === 'rain') drawRain(root, options.now)
  if (weather === 'snow') drawSnow(root, options.now)
}

/**
 * Due fotogrammi di pioggia, in trasparenza: le gocce sono trattini di un pixel,
 * corti e obliqui, e il secondo fotogramma le sposta di quel tanto che basta a
 * farle sembrare vive. Niente di casuale: la stessa goccia cade sempre dove
 * cadeva, così il disegno non balla da un fotogramma all'altro.
 */
function drawRain(ctx: CanvasRenderingContext2D, now: number): void {
  const width = ctx.canvas.width
  const height = ctx.canvas.height
  if (!width || !height) return
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const frame = Math.floor(now / 180) % 2
  const drops = Math.max(40, Math.round((width * height) / 2400))
  ctx.fillStyle = 'rgba(198, 226, 255, 0.34)'
  for (let i = 0; i < drops; i += 1) {
    const x = (i * 53 + frame * 11) % width
    const y = (i * 97 + frame * 37) % height
    ctx.fillRect(x, y, 1, 6)
    ctx.fillRect(x - 1, y + 6, 1, 3)
  }
  // Qualche goccia più vicina, più chiara e più lunga: la pioggia ha due piani.
  ctx.fillStyle = 'rgba(232, 244, 255, 0.5)'
  for (let i = 0; i < drops >> 2; i += 1) {
    const x = (i * 131 + frame * 23 + 17) % width
    const y = (i * 61 + frame * 49 + 9) % height
    ctx.fillRect(x, y, 1, 11)
  }
  ctx.restore()
}

/**
 * La neve: un cielo freddo e fiocchi bianchi che scendono piano.
 *
 * Non è la pioggia con un altro colore. La pioggia è fatta di trattini obliqui,
 * un pixel largo e sei alto, che cambiano posto cinque volte al secondo; la neve
 * è fatta di quadratini che scendono a un terzo di quella velocità e derivano di
 * lato, portati dall'aria, sopra un velo azzurro che raffredda tutta la finestra.
 * Come la pioggia, non ha niente di casuale: lo stesso fiocco cade sempre dove
 * cadeva, così il disegno non balla e la prova può contarlo.
 */
function drawSnow(ctx: CanvasRenderingContext2D, now: number): void {
  const width = ctx.canvas.width
  const height = ctx.canvas.height
  if (!width || !height) return
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  // Il cielo d'inverno: un velo azzurro su tutto, prima dei fiocchi. È quello
  // che rende l'inverno inverno anche quando il fiocco è fermo.
  ctx.fillStyle = 'rgba(184, 210, 236, 0.22)'
  ctx.fillRect(0, 0, width, height)
  // Tre fotogrammi, uno ogni terzo di secondo circa: la neve è lenta.
  const frame = Math.floor(now / 320) % 3
  const flakes = Math.max(36, Math.round((width * height) / 3400))
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
  for (let i = 0; i < flakes; i += 1) {
    const x = (i * 47 + frame * 5 + Math.floor(i / 7) * 3) % width
    const y = (i * 89 + frame * 13) % height
    ctx.fillRect(x, y, 2, 2)
  }
  // Qualche fiocco più vicino: più grande, più tenue, e cade un po' più svelto.
  ctx.fillStyle = 'rgba(226, 240, 255, 0.6)'
  for (let i = 0; i < flakes >> 2; i += 1) {
    const x = (i * 137 + frame * 9 + 23) % width
    const y = (i * 71 + frame * 21 + 11) % height
    ctx.fillRect(x, y, 3, 3)
  }
  ctx.restore()
}
