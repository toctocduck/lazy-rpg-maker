// The engine: how the hero moves, what blocks it, how talking works.
//
// All arithmetic, no drawing and no DOM. The same code runs in the editor when
// you press Play, in the unit tests, and inside the exported HTML game.

import {
  CHARACTERS,
  FEET_IN_CELL,
  TILE_SIZE,
  characterAt,
  defaultLines,
  findHero,
  inMap,
  tileAt,
  type Character,
  type Project
} from './doc'
import { characterMask, maskBlocksBox, tileMask } from './collision'

export type Direction = 'down' | 'up' | 'left' | 'right'

/**
 * The hero collides with its feet, not with its whole body: a head is not an
 * obstacle, and this is what lets you stand with your face over the tile in
 * front of you, the way the games of that era did it.
 *
 * All values are in tiles.
 */
export const BODY_HALF_WIDTH = 0.28
export const BODY_ABOVE = 0.35
export const BODY_BELOW = 0.02

/** How wide the body is, in tiles. Kept for the tests and the status bar. */
export const BODY = BODY_HALF_WIDTH * 2

/** Tiles per second. Quick enough not to bore, slow enough to see. */
export const SPEED = 4.5

export interface Hero {
  /** Position in tiles, at the centre of the body. */
  x: number
  y: number
  direction: Direction
  /** How far it has walked: only used to swing the legs. */
  steps: number
}

export interface Dialogue {
  /** Who is talking, by name. */
  speaker: string
  kind: string
  lines: string[]
  index: number
}

export interface GameState {
  hero: Hero
  dialogue: Dialogue | null
  /** Which character is the hero: keeps it from bumping into itself. */
  heroId: string | null
}

/** What the player is holding down. */
export interface Input {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}

/** A world ready to play: the hero starts where you placed it. */
export function createState(project: Project): GameState {
  const hero = findHero(project)
  return {
    hero: {
      x: hero ? hero.x + 0.5 : project.map.cols / 2,
      y: hero ? hero.y + FEET_IN_CELL : project.map.rows / 2,
      direction: 'down',
      steps: 0
    },
    dialogue: null,
    heroId: hero ? hero.id : null
  }
}

/**
 * Can the hero's feet stand here?
 *
 * The answer is pixel work, not a per-tile flag: the feet box is laid over the
 * cells it touches and compared with the mask of each ground and of each
 * character. So you stop where the tree really is, not at the edge of its cell,
 * and you can walk right past the empty half of a rock.
 */
export function canStand(
  project: Project,
  x: number,
  y: number,
  ignore?: string
): boolean {
  const left = (x - BODY_HALF_WIDTH) * TILE_SIZE
  const right = (x + BODY_HALF_WIDTH) * TILE_SIZE
  const top = (y - BODY_ABOVE) * TILE_SIZE
  const bottom = (y + BODY_BELOW) * TILE_SIZE

  const firstCol = Math.floor(left / TILE_SIZE)
  const lastCol = Math.floor((right - 0.01) / TILE_SIZE)
  const firstRow = Math.floor(top / TILE_SIZE)
  const lastRow = Math.floor((bottom - 0.01) / TILE_SIZE)

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      // Outside the world there is nothing to stand on.
      if (!inMap(project.map, col, row)) return false

      const localLeft = left - col * TILE_SIZE
      const localTop = top - row * TILE_SIZE
      const localRight = right - col * TILE_SIZE
      const localBottom = bottom - row * TILE_SIZE

      if (
        maskBlocksBox(
          tileMask(tileAt(project.map, col, row)),
          localLeft,
          localTop,
          localRight,
          localBottom
        )
      ) {
        return false
      }

      const character = characterAt(project, col, row, ignore)
      if (character && CHARACTERS[character.kind].solid) {
        if (
          maskBlocksBox(
            characterMask(character.kind),
            localLeft,
            localTop,
            localRight,
            localBottom
          )
        ) {
          return false
        }
      }
    }
  }
  return true
}

/**
 * Lets time pass: moves the hero according to the input.
 *
 * `seconds` is the elapsed time. It is capped at a tenth of a second: if the
 * window freezes for a moment, the hero does not walk through walls.
 */
export function advance(
  state: GameState,
  project: Project,
  input: Input,
  seconds: number
): void {
  if (state.dialogue) return
  const dt = Math.min(Math.max(seconds, 0), 0.1)

  // No diagonal movement, like the games we grew up with: it is also more
  // predictable.
  let dx = 0
  let dy = 0
  if (input.left) dx = -1
  else if (input.right) dx = 1
  if (dx === 0) {
    if (input.up) dy = -1
    else if (input.down) dy = 1
  }
  if (dx === 0 && dy === 0) {
    // Standing still: snap the step counter so the legs come back to rest.
    state.hero.steps = Math.round(state.hero.steps)
    return
  }

  if (dx !== 0) state.hero.direction = dx < 0 ? 'left' : 'right'
  else state.hero.direction = dy < 0 ? 'up' : 'down'

  const step = SPEED * dt
  const nextX = state.hero.x + dx * step
  const nextY = state.hero.y + dy * step
  if (!canStand(project, nextX, nextY, state.heroId ?? undefined)) return

  state.hero.x = nextX
  state.hero.y = nextY
  state.hero.steps += step
}

/** The cell right in front of the hero's nose. */
export function cellInFront(hero: Hero): [number, number] {
  const col = Math.floor(hero.x)
  const row = Math.floor(hero.y)
  if (hero.direction === 'up') return [col, row - 1]
  if (hero.direction === 'down') return [col, row + 1]
  if (hero.direction === 'left') return [col - 1, row]
  return [col + 1, row]
}

/** Who is in front of the hero, if anyone. */
export function inFrontOf(project: Project, hero: Hero): Character | null {
  const [col, row] = cellInFront(hero)
  return characterAt(project, col, row)
}

/**
 * The talk key does two things: opens the dialogue with whoever is in front,
 * or moves the open one along. Returns true when something happened.
 */
export function talk(state: GameState, project: Project): boolean {
  if (state.dialogue) {
    advanceDialogue(state)
    return true
  }
  const who = inFrontOf(project, state.hero)
  if (!who) return false
  const lines = who.lines.length ? who.lines : defaultLines(who.kind)
  if (!lines.length) return false
  state.dialogue = {
    speaker: CHARACTERS[who.kind].name,
    kind: who.kind,
    lines: [...lines],
    index: 0
  }
  return true
}

/** Next line, or close when that was the last one. */
export function advanceDialogue(state: GameState): void {
  if (!state.dialogue) return
  state.dialogue.index += 1
  if (state.dialogue.index >= state.dialogue.lines.length) state.dialogue = null
}

export interface View {
  /** Top left corner, in tiles (it can sit mid-tile). */
  x: number
  y: number
  cols: number
  rows: number
}

/**
 * A frame centred on the hero and pinned to the edges of the world, so you
 * never see the void beyond the map.
 */
export function camera(
  state: GameState,
  project: Project,
  cols: number,
  rows: number
): View {
  const map = project.map
  const width = Math.min(Math.max(cols, 1), map.cols)
  const height = Math.min(Math.max(rows, 1), map.rows)
  const x = Math.min(Math.max(state.hero.x - width / 2, 0), map.cols - width)
  const y = Math.min(Math.max(state.hero.y - height / 2, 0), map.rows - height)
  return { x, y, cols: width, rows: height }
}

/** Which walking frame to draw: 0 still, 1 and 2 mid-step, cycling 0-1-0-2. */
export function walkFrame(steps: number): number {
  const phase = Math.floor(steps * 4) % 4
  return phase === 1 ? 1 : phase === 3 ? 2 : 0
}
