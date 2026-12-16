// The screen the web editor opens on: the name, and one line that breathes.
//
// It is the first thing a browser shows, so it is drawn like a cartridge: black
// screen, the wordmark in the pixel face the games use, and under it a line that
// asks for a key. No pictures, no spinner, nothing to load: the whole splash is
// text drawn from bits that are already in the program.
//
// It closes on any key, a click or a tap, or a button of a controller, and it
// fades out instead of vanishing. With `prefers-reduced-motion` the line stops
// breathing and simply waits.

import { drawPixelText, pixelWidth } from '../../shared/pixel-font'
import { t } from '../../shared/i18n'

/** How long one full breath of the line takes, in milliseconds. */
const BREATH = 2200

function element(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing element ${id}`)
  return found
}

/** A key, a click, a tap or a button on a pad: any of them starts the editor. */
function whenAsked(ask: () => void): () => void {
  const events: Array<[string, EventTarget]> = [
    ['keydown', window],
    ['pointerdown', window],
    ['click', window]
  ]
  const handlers = events.map(([name, target]) => {
    const handler = (): void => ask()
    target.addEventListener(name, handler, { passive: true })
    return [name, target, handler] as const
  })
  let stopped = false
  return () => {
    if (stopped) return
    stopped = true
    for (const [name, target, handler] of handlers) target.removeEventListener(name, handler)
  }
}

/** Drawn on the canvas: the name, and the line under it. */
function paint(canvas: HTMLCanvasElement, hintAlpha: number): void {
  const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1))
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width < 2 || height < 2) return
  const pixelWidthTarget = Math.round(width * ratio)
  const pixelHeightTarget = Math.round(height * ratio)
  if (canvas.width !== pixelWidthTarget || canvas.height !== pixelHeightTarget) {
    canvas.width = pixelWidthTarget
    canvas.height = pixelHeightTarget
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#0b0d11'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // The title takes four fifths of the window, in whole pixels of the face: a
  // pixel font scaled by a fraction is a blurry pixel font.
  const title = 'LAZY RPG MAKER'
  const unit = pixelWidth(title, 'pocket-bold')
  const scale = Math.max(1, Math.min(12, Math.floor((canvas.width * 0.8) / unit)))
  const titleHeight = 7 * scale
  // A phone has no keyboard to press, so it is asked the way it can answer.
  // The pointer in use, not any pointer: a laptop with a touchscreen is still
  // driven by a mouse or a trackpad.
  const touching = window.matchMedia?.('(pointer: coarse)').matches === true
  const hintText = touching ? t('Tap to start') : t('Press any key or click')
  const hintScale = Math.max(1, Math.round(scale / 3))
  const lineGap = Math.round(titleHeight * 0.55)

  const middle = canvas.width / 2
  const centreY = canvas.height / 2 - (titleHeight + lineGap + 7 * hintScale) / 2

  ctx.fillStyle = '#f2e7cd'
  drawPixelText(ctx, title, middle, centreY, {
    scale,
    face: 'pocket-bold',
    align: 'center',
    baseline: 'top'
  })

  ctx.globalAlpha = hintAlpha
  ctx.fillStyle = '#f2e7cd'
  drawPixelText(ctx, hintText, middle, centreY + titleHeight + lineGap, {
    scale: hintScale,
    face: 'pocket',
    align: 'center',
    baseline: 'top'
  })
  ctx.globalAlpha = 1
}

/** A button pressed on a pad that is plugged in, if any. */
function padPressed(): boolean {
  const pads = navigator.getGamepads?.()
  if (!pads) return false
  for (const pad of pads) {
    if (pad && pad.buttons.some((button) => button.pressed)) return true
  }
  return false
}

export interface SplashScreen {
  /** Comes back when the player asks to go on. The screen is still up. */
  asked: Promise<void>
  /** Fades the screen away and takes it off the page. */
  hide: () => Promise<void>
}

/**
 * Shows the screen and comes back with two handles: `asked` when the player asks
 * to go on, `hide` to take the screen away.
 *
 * The two are apart on purpose. The window with the ways in is drawn while this
 * screen still covers everything, and only then does it fade: closing it first
 * would show the editor behind it for the time the window takes to appear, which
 * reads as the program opening on the wrong screen.
 *
 * A browser has no other way to start audio either, so the gesture that closes it
 * is also the gesture the mixer needs later.
 */
export function showSplash(): SplashScreen {
  const overlay = element('splash-overlay')
  const canvas = element('splash') as HTMLCanvasElement
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  overlay.classList.remove('hidden', 'out')

  let frame = 0
  let stopAsking = (): void => {}
  const asked = new Promise<void>((resolve) => {
    const finish = (): void => {
      stopAsking()
      window.cancelAnimationFrame(frame)
      resolve()
    }

    const start = performance.now()
    const loop = (now: number): void => {
      // The line arrives half a second late, like the prompt of a cartridge that
      // has just finished showing its name, and then it breathes.
      const arrival = Math.min(1, (now - start) / 500)
      const breath = calm ? 0.85 : 0.2 + 0.8 * (0.5 - 0.5 * Math.cos(((now - start) / BREATH) * Math.PI * 2))
      paint(canvas, arrival * breath)
      if (padPressed()) {
        finish()
        return
      }
      frame = window.requestAnimationFrame(loop)
    }
    frame = window.requestAnimationFrame(loop)

    stopAsking = whenAsked(finish)
    window.addEventListener('resize', () => paint(canvas, 0.85))
  })

  const hide = (): Promise<void> =>
    new Promise<void>((resolve) => {
      overlay.classList.add('out')
      window.setTimeout(() => {
        overlay.classList.add('hidden')
        overlay.classList.remove('out')
        resolve()
      }, 260)
    })

  return { asked, hide }
}
