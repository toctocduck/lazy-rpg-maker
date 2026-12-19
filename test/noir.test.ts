// La luce di una scena e il tempo che ci cade sopra: il grigio del noir e la
// pioggia a due fotogrammi. Sono due cose che si vedono, quindi si provano su un
// foglio che ricorda quello che è stato disegnato.

import { describe, expect, it } from 'vitest'

import { WEATHERS, normalizeProject, weatherOf, type Project } from '../src/shared/doc'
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

function painted(look: 'none' | 'noir', weather: 'none' | 'rain' | 'snow'): Project {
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

  it('la neve si legge da un file, e ci torna com\'era', () => {
    const raw = JSON.parse(JSON.stringify(createStarterProject()))
    raw.places[0].weather = 'snow'
    const project = normalizeProject(raw)
    expect(project.places[0].weather).toBe('snow')
    // Un giro intero: salvata e riletta, la scena nevicante nevicante resta.
    const again = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(again.places[0].weather).toBe('snow')
    // La tabella dei tempi e il lettore sono la stessa lista.
    expect(WEATHERS).toEqual(['none', 'rain', 'snow'])
    expect(weatherOf('snow')).toBe('snow')
    expect(weatherOf('neve')).toBe('none')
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

describe('la neve', () => {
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
  const flakes = (boxes: ReturnType<typeof draw>) =>
    boxes.filter((box) => box.colour.startsWith('rgba(255, 255, 255'))
  const near = (boxes: ReturnType<typeof draw>) =>
    boxes.filter((box) => box.colour.startsWith('rgba(226, 240, 255'))
  const sky = (boxes: ReturnType<typeof draw>) =>
    boxes.filter((box) => box.colour.startsWith('rgba(184, 210, 236'))

  it('cade bianca sopra un cielo freddo, e non è la pioggia', () => {
    const boxes = draw(painted('none', 'snow'), 1000)
    // Il cielo d'inverno: un velo su tutta la finestra, prima dei fiocchi.
    expect(sky(boxes).length).toBe(1)
    expect(sky(boxes)[0].w).toBe(640)
    expect(sky(boxes)[0].h).toBe(576)
    // I fiocchi sono quadratini, non trattini obliqui: due pixel per due.
    const white = flakes(boxes)
    expect(white.length).toBeGreaterThan(36)
    expect(white[0].w).toBe(2)
    expect(white[0].h).toBe(2)
    expect(near(boxes).length).toBeGreaterThan(8)
    expect(near(boxes)[0].w).toBe(3)
    // La neve non porta con sé nemmeno una goccia di pioggia.
    expect(boxes.some((box) => box.colour.startsWith('rgba(198'))).toBe(false)
  })

  it('cade più piano della pioggia, e deriva di lato', () => {
    // La pioggia cambia fotogramma cinque volte al secondo, la neve tre volte
    // ogni secondo: a un terzo di secondo la pioggia si è mossa, la neve no.
    const snowFirst = flakes(draw(painted('none', 'snow'), 0))
    const snowNext = flakes(draw(painted('none', 'snow'), 300))
    expect(snowNext[0].x).toBe(snowFirst[0].x)
    expect(snowNext[0].y).toBe(snowFirst[0].y)
    const rainFirst = draw(painted('none', 'rain'), 0).filter((box) =>
      box.colour.startsWith('rgba(198')
    )
    const rainNext = draw(painted('none', 'rain'), 300).filter((box) =>
      box.colour.startsWith('rgba(198')
    )
    expect(rainNext[0].x === rainFirst[0].x && rainNext[0].y === rainFirst[0].y).toBe(false)
    // Al fotogramma dopo è scesa, spostandosi anche di lato: il fiocco deriva.
    const snowLater = flakes(draw(painted('none', 'snow'), 400))
    expect(snowLater[0].y).not.toBe(snowFirst[0].y)
    expect(snowLater[0].x).not.toBe(snowFirst[0].x)
  })

  it('non cade dove non è chiesta, e la pioggia non diventa neve', () => {
    const clear = draw(painted('none', 'none'), 1000)
    expect(flakes(clear).length).toBe(0)
    expect(sky(clear).length).toBe(0)
    const wet = draw(painted('none', 'rain'), 1000)
    expect(flakes(wet).length).toBe(0)
    expect(sky(wet).length).toBe(0)
  })
})
