// La luce di una scena e il tempo che ci cade sopra: il grigio del noir e la
// pioggia a due fotogrammi. Sono due cose che si vedono, quindi si provano su un
// foglio che ricorda quello che è stato disegnato.

import { describe, expect, it } from 'vitest'

import { normalizeProject, type Project } from '../src/shared/doc'
import { NOIR_CONTRAST, noirPixels } from '../src/shared/look'
import { drawScene } from '../src/shared/render'
import { createState } from '../src/shared/game'
import { createStarterProject } from '../src/shared/starter-world'

/** Le immagini chiedono un canvas, e qui non c'è: se ne presta uno finto. */
function installCanvas(): void {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => frame(320, 288).ctx
    })
  }
}

function frame(width: number, height: number) {
  const boxes: { x: number; y: number; w: number; h: number; colour: string }[] = []
  const target: Record<string, unknown> = {
    canvas: { width, height },
    save: () => undefined,
    restore: () => undefined,
    setTransform: () => undefined,
    translate: () => undefined,
    clip: () => undefined,
    beginPath: () => undefined,
    rect: () => undefined,
    fillRect: (x: number, y: number, w: number, h: number) =>
      boxes.push({ x, y, w, h, colour: String(target.fillStyle) }),
    strokeRect: () => undefined,
    fillText: () => undefined,
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    drawImage: () => undefined,
    getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
    putImageData: () => undefined
  }
  const ctx = new Proxy(target, {
    get: (box, key) => (Reflect.has(box, key) ? Reflect.get(box, key) : () => undefined),
    set: (box, key, value) => Reflect.set(box, key, value)
  }) as unknown as CanvasRenderingContext2D
  return { ctx, boxes }
}

installCanvas()

function painted(look: 'none' | 'noir', weather: 'none' | 'rain'): Project {
  const project = createStarterProject()
  project.places[0].look = look
  project.places[0].weather = weather
  return project
}

describe('il grigio del noir', () => {
  it('toglie il colore e stringe i mezzi toni', () => {
    // Un pixel rosso: la luna dell'occhio lo vede scuro, e il contrasto lo scura ancora.
    const data = new Uint8ClampedArray([255, 0, 0, 255])
    noirPixels(data, 1, 1)
    const [r, g, b, a] = data
    expect(r).toBe(g)
    expect(g).toBe(b)
    expect(a).toBe(255)
    const luma = 0.299 * 255
    expect(r).toBe(Math.round(Math.max(0, (luma - 128) * NOIR_CONTRAST + 128)))
  })

  it('lascia in pace il bianco e il nero', () => {
    const data = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255])
    noirPixels(data, 2, 1)
    expect([...data.slice(0, 3)]).toEqual([255, 255, 255])
    expect([...data.slice(4, 7)]).toEqual([0, 0, 0])
  })
})

describe('la luce e il tempo di una scena', () => {
  it('si leggono da un file e tornano com\'erano', () => {
    const raw = JSON.parse(JSON.stringify(createStarterProject()))
    raw.places[0].look = 'noir'
    raw.places[0].weather = 'rain'
    const project = normalizeProject(raw)
    expect(project.places[0].look).toBe('noir')
    expect(project.places[0].weather).toBe('rain')
  })

  it('una parola che non è una luce torna al suo posto', () => {
    const raw = JSON.parse(JSON.stringify(createStarterProject()))
    raw.places[0].look = 'seppia'
    raw.places[0].weather = 'neve'
    const project = normalizeProject(raw)
    expect(project.places[0].look).toBe('none')
    expect(project.places[0].weather).toBe('none')
  })
})

describe('la pioggia', () => {
  const draw = (project: Project, now: number) => {
    const { ctx, boxes } = frame(640, 576)
    const state = createState(project)
    drawScene(ctx, project, state, {
      cols: 40,
      rows: 36,
      scale: 2,
      now
    } as Parameters<typeof drawScene>[3])
    return boxes
  }

  it('cade sopra ogni cosa quando la scena la chiede', () => {
    const boxes = draw(painted('none', 'rain'), 1000)
    const drops = boxes.filter((box) => box.colour.startsWith('rgba(198, 226, 255'))
    const near = boxes.filter((box) => box.colour.startsWith('rgba(232, 244, 255'))
    expect(drops.length).toBeGreaterThan(40)
    expect(near.length).toBeGreaterThan(10)
    // Una goccia è un trattino: largo un pixel, alto sei.
    expect(drops[0].w).toBe(1)
    expect(drops[0].h).toBe(6)
  })

  it('ha due fotogrammi, e non è la stessa goccia nello stesso posto', () => {
    const first = draw(painted('none', 'rain'), 0).filter((box) => box.colour.startsWith('rgba(198'))
    const second = draw(painted('none', 'rain'), 200).filter((box) => box.colour.startsWith('rgba(198'))
    expect(second.length).toBe(first.length)
    expect(second[0].x === first[0].x && second[0].y === first[0].y).toBe(false)
  })

  it('non cade dove non è chiesta', () => {
    const boxes = draw(painted('none', 'none'), 1000)
    expect(boxes.some((box) => box.colour.startsWith('rgba(198, 226, 255'))).toBe(false)
  })
})
