// The map canvas: painting grounds, placing characters, zooming around.
//
// The editor only shows and edits what is already in the project; the model
// stays in doc.ts and knows nothing about mice.

import {
  here,
  FEET_IN_CELL,
  GRASS,
  TILE_SIZE,
  characterAt,
  inMap,
  IDLE_FRAME_SECONDS,
  isAnimated,
  moveCharacter,
  portalAt,
  portalExitDirection,
  removePortal,
  setTile,
  tileAt,
  zoneAt,
  ZONE_INKS,
  type CharacterKind,
  type Project
} from '../../shared/doc'
import { ART_TILE, CHARACTER_HEIGHT, SEAT_LINE, portalImage, tileImage, tileVariantAt } from '../../shared/art'
import { canStamp, doorOffset, findBuilding } from '../../shared/buildings'
import { gateHolds, type Gate } from '../../shared/game'
import { boxOf, type Box } from '../../shared/region'
import { chairUnder, drawCharacterSprite } from '../../shared/render'
import { decodeDrag, DRAG_TYPE, type PaletteDrag } from '../../shared/drag'
import { beginLine, lineTo, type LineStroke } from '../../shared/stroke'

export type Tool =
  | 'brush'
  | 'fill'
  | 'character'
  | 'portal'
  | 'zone'
  | 'stamp'
  | 'erase'
  | 'select'
  | 'pick'
  | 'line'

/** Everything the canvas needs to ask the rest of the app. */
export interface EditorHost {
  project(): Project
  tool(): Tool
  /** The ground currently picked in the palette. */
  pickedTile(): number
  /** Takes the ground of a cell as the brush: the picker of the tools, and a
   *  maker who wants the stone of the road they are looking at. */
  pickGroundAt(cell: { col: number; row: number }): void
  /** The character currently picked in the palette. */
  pickedKind(): CharacterKind
  /** The building the stamp tool is going to put down, or null. */
  pickedBuilding(): string | null
  /** Stamps the picked building with its door on this cell. */
  stampAt(cell: { col: number; row: number }): void
  /** Places the picked character on the cell, if the cell suits it. */
  placeAt(cell: { col: number; row: number }): void
  /** Picks the thing let go on the map: a tile, a kind, a sheet or a building. */
  dropItem(item: PaletteDrag): void
  /** The sprite sheet picked in the palette, or null for the app's drawing. */
  pickedSheet(): string | null
  /** The cell a portal is being placed on: the wizard does the rest. */
  portalStart(): { col: number; row: number } | null
  setPortalStart(cell: { col: number; row: number } | null): void
  openPortalWizard(cell: { col: number; row: number }): void
  /** Closes the portal wizard and forgets the picked start cell. */
  closePortal(): void
  selectedPortalId(): string | null
  selectPortal(id: string | null): void
  /** The area in hand, or null: a rectangle with a name on it. */
  selectedZoneId(): string | null
  selectZone(id: string | null): void
  /** A rectangle dragged on the map becomes a new zone, called "Zone 5" until renamed. */
  addZone(from: { col: number; row: number }, to: { col: number; row: number }): void
  selectedId(): string | null
  select(id: string | null): void
  /** The commands of whatever stands on a cell, shown where the pointer is. */
  contextMenu(at: { col: number; row: number; x: number; y: number }): void
  /** A change is about to happen: the history takes a snapshot. */
  begin(): void
  /** The change is done. */
  end(): void
  /** Something changed: repaint the panels and save. */
  changed(): void
  cursor(col: number, row: number): void
}

interface Cell {
  col: number
  row: number
}

const MIN_ZOOM = 0.35
const MAX_ZOOM = 4

export class MapEditor {
  private zoom = 1
  private offsetX = 0
  private offsetY = 0
  private hover: Cell | null = null
  private dragging:
    | 'paint'
    | 'pan'
    | 'character'
    | 'zone'
    | 'pinch'
    | 'select'
    | 'line'
    | null = null
  /** The two corners of the selection in hand: the block copy and paste works on. */
  private selectionFrom: Cell | null = null
  private selectionTo: Cell | null = null
  /** The two corners of the area being dragged on the map, if any. */
  private zoneFrom: Cell | null = null
  private zoneTo: Cell | null = null
  private draggingId: string | null = null
  private paintValue = 0
  private lastPainted: Cell | null = null
  /** The line being drawn, when the line tool is the one in hand. */
  private line: LineStroke | null = null
  private panStart = { x: 0, y: 0, offsetX: 0, offsetY: 0 }
  /** The fingers on the canvas, so that two of them can zoom where a wheel cannot. */
  private touches = new Map<number, { x: number; y: number }>()
  /** What the two fingers found when they landed: their distance, the zoom, and
   *  the cell of the map under their midpoint. */
  private pinch = { distance: 1, zoom: 1, worldX: 0, worldY: 0 }
  private keyboardCell: Cell | null = null
  private frame = 0
  private animTimer = 0
  /** Idle animation step, flipped strictly on the idle clock (every 0.5 s). */
  private anim = 0

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: EditorHost
  ) {
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointercancel', this.onPointerUp)
    this.canvas.addEventListener('pointerleave', this.onPointerLeave)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault())
    window.addEventListener('resize', () => this.requestDraw())

    // A thing carried from the palette: the canvas takes it only when it is ours,
    // and shows that the map is ready for it while it hangs over.
    this.canvas.addEventListener('dragover', (event) => {
      if (!event.dataTransfer?.types.includes(DRAG_TYPE)) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
      this.canvas.classList.add('dropping')
    })
    this.canvas.addEventListener('dragleave', () => this.canvas.classList.remove('dropping'))
    this.canvas.addEventListener('drop', (event) => {
      this.canvas.classList.remove('dropping')
      const item = decodeDrag(event.dataTransfer?.getData(DRAG_TYPE) ?? '')
      if (!item) return
      event.preventDefault()
      this.host.dropItem(item)
      this.dropAt(event.clientX, event.clientY)
    })
  }

  /** Fits the whole world in the window: what you want right after opening. */
  fit(): void {
    const project = this.host.project()
    const width = this.canvas.clientWidth || 800
    const height = this.canvas.clientHeight || 600
    const worldWidth = here(project).map.cols * TILE_SIZE
    const worldHeight = here(project).map.rows * TILE_SIZE
    const margin = 28
    const zoom = Math.min(
      (width - margin) / worldWidth,
      (height - margin) / worldHeight
    )
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
    this.offsetX = (worldWidth - width / this.zoom) / 2
    this.offsetY = (worldHeight - height / this.zoom) / 2
    this.requestDraw()
  }

  /** Zooms in or out keeping the centre of the window steady. */
  zoomBy(factor: number): void {
    const width = this.canvas.clientWidth || 800
    const height = this.canvas.clientHeight || 600
    const centreX = this.offsetX + width / (2 * this.zoom)
    const centreY = this.offsetY + height / (2 * this.zoom)
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom * factor))
    this.offsetX = centreX - width / (2 * this.zoom)
    this.offsetY = centreY - height / (2 * this.zoom)
    this.requestDraw()
  }

  /** Where a cell is, in the window: for a menu that has to sit beside it. */
  screenPointOf(col: number, row: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: rect.left + ((col + 0.5) * TILE_SIZE - this.offsetX) * this.zoom,
      y: rect.top + ((row + 0.5) * TILE_SIZE - this.offsetY) * this.zoom
    }
  }

  /** Puts a cell in the middle of the window, at the zoom it has. */
  focusCell(col: number, row: number): void {
    const width = this.canvas.clientWidth || 800
    const height = this.canvas.clientHeight || 600
    this.offsetX = (col + 0.5) * TILE_SIZE - width / (2 * this.zoom)
    this.offsetY = (row + 0.5) * TILE_SIZE - height / (2 * this.zoom)
    this.requestDraw()
  }

  /** Ensures a single idle-animation timer runs while animated assets or water exist. */
  private scheduleIdleTick(): void {
    if (this.animTimer) return
    this.animTimer = window.setTimeout(() => {
      this.animTimer = 0
      if (this.canvas.clientWidth === 0 || this.canvas.clientHeight === 0) return
      this.anim = (this.anim + 1) % 2
      this.requestDraw()
    }, IDLE_FRAME_SECONDS * 1000)
  }

  /** Asks for a repaint on the next frame, so dragging stays smooth. */
  requestDraw(): void {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.draw()
      if (here(this.host.project()).characters.some((one) => isAnimated(one.kind))) {
        this.scheduleIdleTick()
      }
    })
  }

  // ---------------------------------- drawing ----------------------------------

  draw(): void {
    const project = this.host.project()
    const ctx = this.canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    if (width === 0 || height === 0) return
    if (
      this.canvas.width !== Math.round(width * dpr) ||
      this.canvas.height !== Math.round(height * dpr)
    ) {
      this.canvas.width = Math.round(width * dpr)
      this.canvas.height = Math.round(height * dpr)
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#0b0d11'
    ctx.fillRect(0, 0, width, height)

    const worldWidth = here(project).map.cols * TILE_SIZE
    const worldHeight = here(project).map.rows * TILE_SIZE

    ctx.save()
    ctx.scale(this.zoom, this.zoom)
    ctx.translate(-this.offsetX, -this.offsetY)

    // The world sits on a slightly lighter board, with a soft edge.
    ctx.fillStyle = '#0f1218'
    ctx.fillRect(0, 0, worldWidth, worldHeight)

    const firstCol = Math.max(0, Math.floor(this.offsetX / TILE_SIZE))
    const firstRow = Math.max(0, Math.floor(this.offsetY / TILE_SIZE))
    const lastCol = Math.min(
      here(project).map.cols - 1,
      Math.ceil((this.offsetX + width / this.zoom) / TILE_SIZE)
    )
    const lastRow = Math.min(
      here(project).map.rows - 1,
      Math.ceil((this.offsetY + height / this.zoom) / TILE_SIZE)
    )

    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const image = tileImage(
          tileAt(here(project).map, col, row),
          tileVariantAt(col, row),
          this.anim % 2
        )
        ctx.drawImage(image, col * TILE_SIZE, row * TILE_SIZE)
      }
    }

    if (this.zoom >= 0.85) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)'
      ctx.lineWidth = 1 / this.zoom
      ctx.beginPath()
      for (let col = firstCol; col <= lastCol + 1; col++) {
        const x = Math.round(col * TILE_SIZE) + 0.5 / this.zoom
        ctx.moveTo(x, firstRow * TILE_SIZE)
        ctx.lineTo(x, (lastRow + 1) * TILE_SIZE)
      }
      for (let row = firstRow; row <= lastRow + 1; row++) {
        const y = Math.round(row * TILE_SIZE) + 0.5 / this.zoom
        ctx.moveTo(firstCol * TILE_SIZE, y)
        ctx.lineTo((lastCol + 1) * TILE_SIZE, y)
      }
      ctx.stroke()
    }

    for (const portal of here(project).portals) {
      // A way out of the picture is an arrow over the ground the maker painted, and
      // it points out of the scene: the side it sits on is what aims it.
      const image = portalImage(portal.kind, 0, portalExitDirection(project, portal))
      ctx.drawImage(image, portal.col * TILE_SIZE, portal.row * TILE_SIZE)
    }

    const ordered = [...here(project).characters].sort((a, b) => a.y - b.y)
    // The world as it is before anybody plays: a prop that waits for the story
    // is drawn faint, with a dotted cell, so it is not mistaken for a thing the
    // player will see at once.
    const opening: Gate = { flags: {}, quests: {} }
    for (const flag of project.flags) opening.flags[flag.id] = flag.start
    for (const character of ordered) {
      const visible = gateHolds(opening, character.visibleIf)
      // A person on a chair is drawn sitting here too: the desk shows the game,
      // and two pictures of one scene is how a maker stops trusting either.
      const chair = chairUnder(here(project).characters, character.kind, character.x, character.y)
      ctx.save()
      if (!visible) ctx.globalAlpha = 0.35
      const feet = {
        x: (character.x + 0.5) * TILE_SIZE,
        y: (character.y + FEET_IN_CELL) * TILE_SIZE
      }
      if (chair) {
        ctx.beginPath()
        ctx.rect(
          Math.round(feet.x) - ART_TILE,
          Math.round(feet.y) - CHARACTER_HEIGHT,
          ART_TILE * 2,
          SEAT_LINE
        )
        ctx.clip()
      }
      drawCharacterSprite(ctx, project, character, {
        direction: chair ? chair.direction : character.direction,
        step: isAnimated(character.kind) ? this.anim % 2 : 0,
        x: feet.x,
        y: feet.y,
        shadow: !chair
      })
      ctx.restore()
      if (visible) continue
      ctx.save()
      ctx.strokeStyle = 'rgba(178, 148, 232, 0.85)'
      ctx.lineWidth = 1 / this.zoom
      ctx.setLineDash([3 / this.zoom, 2 / this.zoom])
      ctx.strokeRect(
        character.x * TILE_SIZE + 2,
        character.y * TILE_SIZE + 2,
        TILE_SIZE - 4,
        TILE_SIZE - 4
      )
      ctx.restore()
    }

    // Portals are triggers, not decoration: a ring says "you can step here".
    for (const portal of here(project).portals) {
      const selected = portal.id === this.host.selectedPortalId()
      ctx.strokeStyle = selected ? '#7ec8a0' : 'rgba(232, 196, 81, 0.85)'
      ctx.lineWidth = (selected ? 2 : 1.5) / this.zoom
      ctx.strokeRect(
        portal.col * TILE_SIZE + 2,
        portal.row * TILE_SIZE + 2,
        TILE_SIZE - 4,
        TILE_SIZE - 4
      )
      // Draw the destination marker only when the portal stays in this scene.
      if (selected && (!portal.placeId || portal.placeId === here(project).id)) {
        ctx.strokeStyle = '#7ec8a0'
        ctx.beginPath()
        ctx.arc(
          (portal.toCol + 0.5) * TILE_SIZE,
          (portal.toRow + 0.5) * TILE_SIZE,
          5,
          0,
          Math.PI * 2
        )
        ctx.stroke()
      }
    }

    // The areas of the map, each in its own colour.
    const zoning = this.host.tool() === 'zone'
    for (const zone of here(project).zones) {
      const ink = ZONE_INKS[zone.ink] ?? ZONE_INKS[0]
      const chosen = zone.id === this.host.selectedZoneId()
      ctx.fillStyle = ink
      ctx.globalAlpha = chosen ? 0.3 : zoning ? 0.16 : 0.07
      ctx.fillRect(
        zone.col * TILE_SIZE,
        zone.row * TILE_SIZE,
        zone.cols * TILE_SIZE,
        zone.rows * TILE_SIZE
      )
      ctx.globalAlpha = 1
      ctx.strokeStyle = ink
      ctx.lineWidth = (chosen ? 2.5 : 1.5) / this.zoom
      if (!chosen) ctx.setLineDash([4 / this.zoom, 3 / this.zoom])
      ctx.strokeRect(
        zone.col * TILE_SIZE,
        zone.row * TILE_SIZE,
        zone.cols * TILE_SIZE,
        zone.rows * TILE_SIZE
      )
      ctx.setLineDash([])
      if (!zoning && !chosen) continue
      const size = Math.max(9, Math.round(11 / this.zoom))
      ctx.font = `${size}px system-ui, sans-serif`
      ctx.fillStyle = ink
      ctx.fillText(zone.name, zone.col * TILE_SIZE + 3, zone.row * TILE_SIZE + size + 2)
    }

    if (this.zoneFrom && this.zoneTo) {
      const col = Math.min(this.zoneFrom.col, this.zoneTo.col)
      const row = Math.min(this.zoneFrom.row, this.zoneTo.row)
      const cols = Math.abs(this.zoneFrom.col - this.zoneTo.col) + 1
      const rows = Math.abs(this.zoneFrom.row - this.zoneTo.row) + 1
      ctx.fillStyle = 'rgba(232, 196, 81, 0.18)'
      ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, cols * TILE_SIZE, rows * TILE_SIZE)
      ctx.strokeStyle = '#e8c451'
      ctx.lineWidth = 2 / this.zoom
      ctx.strokeRect(col * TILE_SIZE, row * TILE_SIZE, cols * TILE_SIZE, rows * TILE_SIZE)
    }

    const box = this.selection
    if (box) {
      ctx.fillStyle = 'rgba(126, 200, 160, 0.14)'
      ctx.fillRect(box.col * TILE_SIZE, box.row * TILE_SIZE, box.cols * TILE_SIZE, box.rows * TILE_SIZE)
      ctx.strokeStyle = '#7ec8a0'
      ctx.lineWidth = 2 / this.zoom
      ctx.setLineDash([6 / this.zoom, 4 / this.zoom])
      ctx.strokeRect(
        box.col * TILE_SIZE,
        box.row * TILE_SIZE,
        box.cols * TILE_SIZE,
        box.rows * TILE_SIZE
      )
      ctx.setLineDash([])
    }

    // The first click of a portal: where you go in.
    const start = this.host.portalStart()
    if (start) {
      ctx.strokeStyle = '#e8c451'
      ctx.lineWidth = 2 / this.zoom
      ctx.setLineDash([5 / this.zoom, 3 / this.zoom])
      ctx.strokeRect(start.col * TILE_SIZE, start.row * TILE_SIZE, TILE_SIZE, TILE_SIZE)
      ctx.setLineDash([])
      if (this.hover && inMap(here(project).map, this.hover.col, this.hover.row)) {
        ctx.strokeStyle = 'rgba(232, 196, 81, 0.7)'
        ctx.beginPath()
        ctx.moveTo((start.col + 0.5) * TILE_SIZE, (start.row + 0.5) * TILE_SIZE)
        ctx.lineTo((this.hover.col + 0.5) * TILE_SIZE, (this.hover.row + 0.5) * TILE_SIZE)
        ctx.stroke()
      }
    }

    // The building in hand, as a ghost over the map.
    if (this.host.tool() === 'stamp' && this.hover) {
      const preset = findBuilding(this.host.pickedBuilding())
      if (preset) {
        const door = doorOffset(preset)
        const col0 = this.hover.col - door.col
        const row0 = this.hover.row - door.row
        const fits = canStamp(project, preset.id, this.hover.col, this.hover.row) === 'ok'
        ctx.fillStyle = fits ? 'rgba(126, 200, 160, 0.16)' : 'rgba(214, 106, 106, 0.16)'
        ctx.fillRect(
          col0 * TILE_SIZE,
          row0 * TILE_SIZE,
          preset.cols * TILE_SIZE,
          preset.rows * TILE_SIZE
        )
        ctx.strokeStyle = fits ? '#7ec8a0' : '#d66a6a'
        ctx.lineWidth = 2 / this.zoom
        ctx.strokeRect(
          col0 * TILE_SIZE,
          row0 * TILE_SIZE,
          preset.cols * TILE_SIZE,
          preset.rows * TILE_SIZE
        )
        ctx.strokeRect(
          this.hover.col * TILE_SIZE + 2 / this.zoom,
          this.hover.row * TILE_SIZE + 2 / this.zoom,
          TILE_SIZE - 4 / this.zoom,
          TILE_SIZE - 4 / this.zoom
        )
      }
    }

    // The selected character gets a ring around its feet.
    const selectedId = this.host.selectedId()
    const selected = selectedId
      ? here(project).characters.find((c) => c.id === selectedId)
      : undefined
    if (selected) {
      ctx.strokeStyle = '#7ec8a0'
      ctx.lineWidth = 2 / this.zoom
      ctx.beginPath()
      ctx.ellipse(
        (selected.x + 0.5) * TILE_SIZE,
        (selected.y + FEET_IN_CELL) * TILE_SIZE - 3,
        13,
        8,
        0,
        0,
        Math.PI * 2
      )
      ctx.stroke()
    }

    // The keyboard cursor, mint and a touch larger than the mouse one.
    if (this.keyboardCell) {
      const x = this.keyboardCell.col * TILE_SIZE
      const y = this.keyboardCell.row * TILE_SIZE
      ctx.fillStyle = 'rgba(126, 200, 160, 0.12)'
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE)
      ctx.strokeStyle = '#7ec8a0'
      ctx.lineWidth = 2 / this.zoom
      ctx.strokeRect(
        x + 1 / this.zoom,
        y + 1 / this.zoom,
        TILE_SIZE - 2 / this.zoom,
        TILE_SIZE - 2 / this.zoom
      )
    }

    // The cell under the mouse.
    if (this.hover && inMap(here(project).map, this.hover.col, this.hover.row)) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'
      ctx.lineWidth = 1.5 / this.zoom
      ctx.strokeRect(
        this.hover.col * TILE_SIZE + 0.5 / this.zoom,
        this.hover.row * TILE_SIZE + 0.5 / this.zoom,
        TILE_SIZE - 1 / this.zoom,
        TILE_SIZE - 1 / this.zoom
      )
    }

    ctx.restore()

    // Frame around the world, so the edge is obvious.
    const left = (0 - this.offsetX) * this.zoom
    const top = (0 - this.offsetY) * this.zoom
    ctx.strokeStyle = '#262c37'
    ctx.lineWidth = 1
    ctx.strokeRect(left, top, worldWidth * this.zoom, worldHeight * this.zoom)
  }

  // ---------------------------------- mouse ----------------------------------

  /** The cell under a point of the page, in the world's own cells. */
  cellAt(clientX: number, clientY: number): Cell {
    const rect = this.canvas.getBoundingClientRect()
    const worldX = this.offsetX + (clientX - rect.left) / this.zoom
    const worldY = this.offsetY + (clientY - rect.top) / this.zoom
    return { col: Math.floor(worldX / TILE_SIZE), row: Math.floor(worldY / TILE_SIZE) }
  }

  private cellFromEvent(event: PointerEvent | WheelEvent): Cell {
    return this.cellAt(event.clientX, event.clientY)
  }

  /**
   * A thing let go on the map, at this point of the page: a left press on the
   * cell it landed on. The gesture is over before the press returns, or the next
   * stroke would belong to a pointer that no longer exists.
   */
  dropAt(clientX: number, clientY: number): Cell {
    const cell = this.cellAt(clientX, clientY)
    this.press(cell, { button: 0, clientX, clientY })
    if (this.dragging === 'paint' || this.dragging === 'character' || this.dragging === 'line') {
      this.host.end()
    }
    this.dragging = null
    this.draggingId = null
    this.lastPainted = null
    this.zoneFrom = null
    this.zoneTo = null
    this.requestDraw()
    return cell
  }

  /** The client point at the middle of a cell: the inverse of cellFromEvent,
   *  so a test can click a cell it chose in the world instead of a fixed offset. */
  clientFromCell(col: number, row: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: rect.left + (col * TILE_SIZE + TILE_SIZE / 2 - this.offsetX) * this.zoom,
      y: rect.top + (row * TILE_SIZE + TILE_SIZE / 2 - this.offsetY) * this.zoom
    }
  }

  private onPointerDown = (event: PointerEvent): void => {
    try {
      this.canvas.setPointerCapture(event.pointerId)
    } catch {
      /* synthetic events in tests may not carry an active pointerId */
    }

    // Touch: one finger paints as the mouse does, two fingers zoom.
    if (event.pointerType === 'touch') {
      this.touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (this.touches.size === 2) {
        this.beginPinch()
        return
      }
    }

    this.press(this.cellFromEvent(event), event)
  }

  /**
   * The whole of a press, once the cell is known: a pointer of its own, or a
   * thing let go on the map, which is the same gesture in one movement.
   */
  private press(cell: Cell, event: { button: number; clientX: number; clientY: number }): void {
    const project = this.host.project()
    const inside = inMap(here(project).map, cell.col, cell.row)

    // Middle button: move the view around.
    if (event.button === 1) {
      this.dragging = 'pan'
      this.panStart = {
        x: event.clientX,
        y: event.clientY,
        offsetX: this.offsetX,
        offsetY: this.offsetY
      }
      return
    }

    if (!inside) return

    if (this.host.tool() === 'portal') {
      const existing = portalAt(project, cell.col, cell.row)
      if (event.button === 2) {
        if (existing) {
          this.host.begin()
          removePortal(project, existing.id)
          this.host.end()
          this.host.changed()
        }
        return
      }
      if (event.button !== 0) return
      if (existing) {
        this.host.selectPortal(existing.id)
        this.host.changed()
        return
      }
      this.host.setPortalStart(cell)
      this.host.openPortalWizard(cell)
      this.host.changed()
      return
    }

    if (this.host.tool() === 'zone') {
      if (event.button !== 0) return
      this.zoneFrom = cell
      this.zoneTo = cell
      this.dragging = 'zone'
      return
    }

    // The rectangle of cells a copy works on. A single click marks one cell,
    // which is also the corner a block is pasted at.
    if (this.host.tool() === 'select') {
      if (event.button !== 0) return
      this.selectionFrom = cell
      this.selectionTo = cell
      this.dragging = 'select'
      this.host.changed()
      this.requestDraw()
      return
    }

    // The eraser tool: the same stroke the right button makes, for the fingers
    // that have no right button.
    if (this.host.tool() === 'erase') {
      if (event.button !== 0) return
      this.paintValue = GRASS
      this.host.begin()
      this.dragging = 'paint'
      this.lastPainted = null
      this.paintTo(cell)
      this.host.changed()
      return
    }

    // The picker takes the ground of the cell under the pointer as the brush, and
    // nothing else: the character standing there is not what was asked for.
    if (this.host.tool() === 'pick') {
      if (event.button !== 0) return
      this.host.pickGroundAt(cell)
      return
    }

    // The line tool: one straight stroke of the current ground, chosen by dragging
    // and painted while it is chosen.
    if (this.host.tool() === 'line') {
      if (event.button !== 0) return
      this.paintValue = this.host.pickedTile()
      this.line = beginLine(cell, this.paintValue)
      this.host.begin()
      this.dragging = 'line'
      lineTo(here(project).map, this.line, cell)
      this.host.changed()
      return
    }

    // Right button on a character: its own commands. On anything else: back to
    // grass, the lazy eraser.
    if (event.button === 2) {
      const standing = characterAt(project, cell.col, cell.row)
      if (standing) {
        this.host.select(standing.id)
        this.host.contextMenu({
          col: cell.col,
          row: cell.row,
          x: event.clientX,
          y: event.clientY
        })
        return
      }
      this.paintValue = GRASS
      this.host.begin()
      this.dragging = 'paint'
      this.lastPainted = null
      this.paintTo(cell)
      this.host.changed()
      return
    }

    if (event.button !== 0) return

    if (this.host.tool() === 'stamp') {
      this.host.stampAt(cell)
      return
    }

    // Clicking a character picks it up: dragging moves it.
    const hit = characterAt(project, cell.col, cell.row)
    if (hit) {
      this.host.select(hit.id)
      this.dragging = 'character'
      this.draggingId = hit.id
      this.host.begin()
      this.host.changed()
      return
    }

    if (this.host.tool() === 'character') {
      this.host.placeAt(cell)
      return
    }

    if (this.host.tool() === 'fill') {
      this.host.begin()
      this.floodFill(cell, this.host.pickedTile())
      this.host.end()
      this.host.changed()
      return
    }

    this.paintValue = this.host.pickedTile()
    this.host.begin()
    this.dragging = 'paint'
    this.lastPainted = null
    this.paintTo(cell)
    this.host.changed()
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (this.dragging === 'pinch') {
      if (event.pointerType === 'touch') {
        this.touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
      }
      this.movePinch()
      return
    }

    this.hover = this.cellFromEvent(event)
    this.host.cursor(this.hover.col, this.hover.row)

    if (this.dragging === 'pan') {
      this.offsetX =
        this.panStart.offsetX - (event.clientX - this.panStart.x) / this.zoom
      this.offsetY =
        this.panStart.offsetY - (event.clientY - this.panStart.y) / this.zoom
      this.requestDraw()
      return
    }

    const project = this.host.project()
    if (this.dragging === 'paint') {
      this.paintTo(this.hover)
      this.host.changed()
      return
    }

    if (this.dragging === 'line' && this.line) {
      lineTo(here(project).map, this.line, this.hover)
      this.host.changed()
      return
    }

    if (this.dragging === 'zone' && this.zoneFrom) {
      if (inMap(here(project).map, this.hover.col, this.hover.row)) {
        this.zoneTo = { col: this.hover.col, row: this.hover.row }
        this.requestDraw()
      }
      return
    }

    if (this.dragging === 'select' && this.selectionFrom) {
      if (inMap(here(project).map, this.hover.col, this.hover.row)) {
        this.selectionTo = { col: this.hover.col, row: this.hover.row }
        this.host.changed()
        this.requestDraw()
      }
      return
    }

    if (this.dragging === 'character' && this.draggingId) {
      if (inMap(here(project).map, this.hover.col, this.hover.row)) {
        if (moveCharacter(project, this.draggingId, this.hover.col, this.hover.row)) {
          this.host.changed()
        }
      }
      return
    }

    this.requestDraw()
  }

  private onPointerUp = (event: PointerEvent): void => {
    this.touches.delete(event.pointerId)
    try {
      if (this.canvas.hasPointerCapture(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId)
      }
    } catch {
      /* ignore */
    }
    if (this.dragging === 'pinch') {
      if (this.touches.size < 2) this.dragging = null
      return
    }
    if (this.dragging === 'paint' || this.dragging === 'character' || this.dragging === 'line') {
      this.host.end()
    }
    this.line = null
    if (this.dragging === 'zone' && this.zoneFrom) {
      const from = this.zoneFrom
      const to = this.zoneTo ?? from
      this.zoneFrom = null
      this.zoneTo = null
      if (from.col === to.col && from.row === to.row) {
        const project = this.host.project()
        this.host.selectZone(zoneAt(project, from.col, from.row)?.id ?? null)
        this.host.changed()
      } else {
        this.host.addZone(from, to)
      }
    }
    this.dragging = null
    this.draggingId = null
    this.lastPainted = null
    this.requestDraw()
  }

  private onPointerLeave = (): void => {
    this.hover = null
    this.requestDraw()
  }

  /**
   * Two fingers on the canvas: the distance between them sets the zoom and
   * their midpoint stays over the same cell of the map, which is what a pinch
   * does everywhere else. A stroke that was already painting is closed first, so
   * the undo step is not left open.
   */
  private beginPinch(): void {
    if (this.dragging === 'paint' || this.dragging === 'character' || this.dragging === 'line') {
      this.host.end()
      this.line = null
    }
    const points = [...this.touches.values()]
    if (points.length < 2) return
    const [a, b] = points
    const rect = this.canvas.getBoundingClientRect()
    this.dragging = 'pinch'
    this.pinch.distance = Math.hypot(a.x - b.x, a.y - b.y) || 1
    this.pinch.zoom = this.zoom
    this.pinch.worldX = this.offsetX + ((a.x + b.x) / 2 - rect.left) / this.zoom
    this.pinch.worldY = this.offsetY + ((a.y + b.y) / 2 - rect.top) / this.zoom
  }

  private movePinch(): void {
    const points = [...this.touches.values()]
    if (points.length < 2) return
    const [a, b] = points
    const rect = this.canvas.getBoundingClientRect()
    const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1
    const wanted = this.pinch.zoom * (distance / this.pinch.distance)
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, wanted))
    this.offsetX = this.pinch.worldX - ((a.x + b.x) / 2 - rect.left) / this.zoom
    this.offsetY = this.pinch.worldY - ((a.y + b.y) / 2 - rect.top) / this.zoom
    this.requestDraw()
  }

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    // CTRL and SHIFT turn the wheel into a hand: sideways with the first, up and
    // down with the second, and the zoom stays where it is. The plain wheel keeps
    // zooming, because that is what a wheel already means on a map.
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      // A wheel that counts lines and not pixels says sixteen of them a notch.
      const notch = event.deltaMode === 1 ? 16 : 1
      const sideways = event.ctrlKey || event.metaKey ? event.deltaY * notch : 0
      const upAndDown = event.shiftKey ? event.deltaY * notch : 0
      this.panBy(sideways / this.zoom, upAndDown / this.zoom)
      return
    }
    const rect = this.canvas.getBoundingClientRect()
    const screenX = event.clientX - rect.left
    const screenY = event.clientY - rect.top
    const worldX = this.offsetX + screenX / this.zoom
    const worldY = this.offsetY + screenY / this.zoom

    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom * factor))

    // Keep the point under the mouse where it is.
    this.offsetX = worldX - screenX / this.zoom
    this.offsetY = worldY - screenY / this.zoom
    this.requestDraw()
  }

  /**
   * Moves the map under the window, in world units. Two cells of the world always
   * stay in sight: a hand that runs away would leave a window of nothing, and
   * Ctrl+0 would be the only way back.
   */
  private panBy(dx: number, dy: number): void {
    const width = this.canvas.clientWidth || 800
    const height = this.canvas.clientHeight || 600
    const map = here(this.host.project()).map
    const keep = (TILE_SIZE * 2) / this.zoom
    const lowX = Math.min(keep - width / this.zoom, map.cols * TILE_SIZE - keep)
    const highX = Math.max(keep - width / this.zoom, map.cols * TILE_SIZE - keep)
    const lowY = Math.min(keep - height / this.zoom, map.rows * TILE_SIZE - keep)
    const highY = Math.max(keep - height / this.zoom, map.rows * TILE_SIZE - keep)
    this.offsetX = Math.min(highX, Math.max(lowX, this.offsetX + dx))
    this.offsetY = Math.min(highY, Math.max(lowY, this.offsetY + dy))
    this.requestDraw()
  }

  // ------------------------------ keyboard cursor ------------------------------

  /** The rectangle of cells in hand, or null when nothing is selected. */
  get selection(): Box | null {
    if (!this.selectionFrom || !this.selectionTo) return null
    const box = boxOf(here(this.host.project()), this.selectionFrom, this.selectionTo)
    return box.cols > 0 && box.rows > 0 ? box : null
  }

  /** Forgets the selection: another scene, or a paste that is done with it. */
  clearSelection(): void {
    this.selectionFrom = null
    this.selectionTo = null
    this.requestDraw()
  }

  /** Puts a selection on the map from outside, e.g. right after a paste. */
  setSelection(from: Cell, to: Cell): void {
    this.selectionFrom = from
    this.selectionTo = to
    this.requestDraw()
  }

  get cursor(): Cell | null {
    return this.keyboardCell
  }

  /** Puts the keyboard cursor somewhere and keeps it on screen. */
  setCursor(col: number, row: number): void {
    const project = this.host.project()
    this.keyboardCell = {
      col: Math.min(Math.max(col, 0), here(project).map.cols - 1),
      row: Math.min(Math.max(row, 0), here(project).map.rows - 1)
    }
    this.ensureVisible(this.keyboardCell)
    this.requestDraw()
  }

  moveCursor(dx: number, dy: number): void {
    const current = this.keyboardCell ?? { col: 0, row: 0 }
    this.setCursor(current.col + dx, current.row + dy)
  }

  clearCursor(): void {
    this.keyboardCell = null
    this.requestDraw()
  }

  /** Scrolls just enough to bring a cell into view, with a little air around it. */
  private ensureVisible(cell: Cell): void {
    const width = this.canvas.clientWidth || 800
    const height = this.canvas.clientHeight || 600
    const margin = 2 * TILE_SIZE
    const left = cell.col * TILE_SIZE
    const right = left + TILE_SIZE
    const top = cell.row * TILE_SIZE
    const bottom = top + TILE_SIZE
    const viewWidth = width / this.zoom
    const viewHeight = height / this.zoom

    if (left - margin < this.offsetX) this.offsetX = left - margin
    else if (right + margin > this.offsetX + viewWidth) {
      this.offsetX = right + margin - viewWidth
    }

    if (top - margin < this.offsetY) this.offsetY = top - margin
    else if (bottom + margin > this.offsetY + viewHeight) {
      this.offsetY = bottom + margin - viewHeight
    }
  }

  // --------------------------------- painting ---------------------------------

  paintCell(col: number, row: number, value: number): void {
    this.host.begin()
    const project = this.host.project()
    setTile(here(project).map, col, row, value)
    this.host.end()
    this.host.changed()
    this.requestDraw()
  }

  fillCell(col: number, row: number, value: number): void {
    this.host.begin()
    this.floodFill({ col, row }, value)
    this.host.end()
    this.host.changed()
  }

  /** Places the picked character, or picks the one already standing there. */
  placeOrSelect(col: number, row: number): void {
    const project = this.host.project()
    // The Select tool from the keyboard: Enter marks the corner of a block, and
    // the arrows can then carry the rectangle to its opposite corner.
    if (this.host.tool() === 'select') {
      if (!this.selectionFrom) {
        this.selectionFrom = { col, row }
        this.selectionTo = { col, row }
      } else {
        this.selectionTo = { col, row }
      }
      this.host.changed()
      this.requestDraw()
      return
    }
    if (this.host.tool() === 'zone') {
      const zone = zoneAt(project, col, row)
      if (zone) {
        this.host.selectZone(zone.id)
        this.host.changed()
        return
      }
      this.host.addZone({ col, row }, { col, row })
      return
    }
    const hit = characterAt(project, col, row)
    if (hit) {
      this.host.select(hit.id)
      this.host.changed()
      return
    }
    if (this.host.tool() === 'portal') {
      const existing = portalAt(project, col, row)
      if (existing) {
        this.host.selectPortal(existing.id)
        this.host.changed()
        return
      }
      this.host.setPortalStart({ col, row })
      this.host.openPortalWizard({ col, row })
      this.host.changed()
      return
    }
    if (this.host.tool() === 'stamp') {
      this.host.stampAt({ col, row })
      return
    }
    if (this.host.tool() !== 'character') {
      this.host.select(null)
      this.host.changed()
      return
    }
    this.host.placeAt({ col, row })
  }

  /** Paints from the last cell to this one, so fast drags leave no gaps. */
  private paintTo(cell: Cell): void {
    const project = this.host.project()
    const from = this.lastPainted ?? cell
    const steps = Math.max(Math.abs(cell.col - from.col), Math.abs(cell.row - from.row))
    for (let i = 0; i <= steps; i++) {
      const ratio = steps === 0 ? 0 : i / steps
      const col = Math.round(from.col + (cell.col - from.col) * ratio)
      const row = Math.round(from.row + (cell.row - from.row) * ratio)
      setTile(here(project).map, col, row, this.paintValue)
    }
    this.lastPainted = cell
    this.requestDraw()
  }

  /** Fills the connected area that has the same ground. */
  private floodFill(start: Cell, value: number): void {
    const project = this.host.project()
    const target = tileAt(here(project).map, start.col, start.row)
    if (target === value) return

    const queue: Cell[] = [start]
    const seen = new Set<number>()
    const limit = here(project).map.cols * here(project).map.rows

    while (queue.length && seen.size <= limit) {
      const cell = queue.pop() as Cell
      const key = cell.row * here(project).map.cols + cell.col
      if (seen.has(key)) continue
      if (!inMap(here(project).map, cell.col, cell.row)) continue
      if (tileAt(here(project).map, cell.col, cell.row) !== target) continue

      seen.add(key)
      setTile(here(project).map, cell.col, cell.row, value)
      queue.push({ col: cell.col + 1, row: cell.row })
      queue.push({ col: cell.col - 1, row: cell.row })
      queue.push({ col: cell.col, row: cell.row + 1 })
      queue.push({ col: cell.col, row: cell.row - 1 })
    }
    this.requestDraw()
  }
}