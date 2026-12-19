// Turning a project into one HTML file you can double click.
//
// There is no build step for the player: the engine is already bundled as a
// single script (out/runtime/engine.js) and gets pasted into the page together
// with the project data. One file, no dependencies, works offline.

import type { Project } from './doc'
import { SHIPPED_LOCALES, type ShippedLocale } from './locales-data'

/** A file name that no operating system will complain about. */
export function safeFileName(name: string): string {
  const clean = name
    .normalize('NFKD')
    .replace(/[^\w\s.-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 60)
  return clean || 'my-game'
}

/** Escapes the characters that would close the surrounding script tag. */
function escapeForScript(text: string): string {
  return text
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export interface GamePageOptions {
  /**
   * A page made for a phone: no zooming, no bouncing, the pad always on, and
   * the notch taken into account. The engine is the same one.
   */
  mobile?: boolean
  /**
   * The language the game speaks, as the file a translator wrote. It travels
   * inside the page, so the player needs nothing beside it; null (or English)
   * means the game speaks English, which is the language it is written in.
   */
  locale?: ShippedLocale | null
}

/**
 * The language an exported game speaks: the one the project names when it
 * names one, and otherwise the one the maker's workshop is set to. English
 * needs no file — it is the language the phrases are written in — and a code
 * nobody translated falls back to English rather than to a broken game.
 */
export function localeForGame(project: Project, preference: string): ShippedLocale | null {
  const wanted = project.language || preference
  if (!wanted || wanted === 'en') return null
  return SHIPPED_LOCALES.find((one) => one.code === wanted) ?? null
}

/**
 * The whole game as one HTML page.
 *
 * `runtime` is the bundled engine, `project` what the player will actually see.
 */
export function buildGameHtml(project: Project, runtime: string, options: GamePageOptions = {}): string {
  const data = escapeForScript(JSON.stringify(project))
  // Inside a <script> the sequence "</script" ends the block, even inside a
  // string. Escaping the slash keeps the JavaScript identical and the page intact.
  const engine = runtime.replace(/<\/script/gi, '<\\/script')
  const title = escapeHtml(project.name)
  const mobile = options.mobile === true
  // The language of the game travels in the page beside the project: the engine
  // reads it at boot and speaks it, and the player never opens a preference.
  const locale = options.locale && options.locale.code !== 'en' ? options.locale : null
  const localeData = locale
    ? `<script type="application/json" id="locale">${escapeForScript(
        JSON.stringify({ code: locale.code, name: locale.name, xml: locale.xml })
      )}</script>\n`
    : ''
  const lang = escapeHtml(locale ? locale.code : 'en')

  const viewport = mobile
    ? 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
    : 'width=device-width, initial-scale=1'

  // A phone page is a page that must not move under the finger: no pinch on the
  // page, no bounce at the edges, no grey flash on a tap.
  const head = mobile
    ? `<meta name="viewport" content="${viewport}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0f1116">
<title>${title}</title>
<style>
  html, body {
    margin: 0;
    height: 100%;
    background: #0f1116;
    overscroll-behavior: none;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  body {
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  canvas { display: block; image-rendering: pixelated; touch-action: none; }
</style>`
    : `<meta name="viewport" content="${viewport}">
<title>${title}</title>
<style>
  html, body { margin: 0; height: 100%; background: #0f1116; }
  body { display: flex; align-items: center; justify-content: center; overflow: hidden; }
  canvas { display: block; image-rendering: pixelated; }
</style>`

  return `<!doctype html>
<html lang="${lang}"${mobile ? ' data-pad="always"' : ''}>
<head>
<meta charset="utf-8">
${head}
</head>
<body>
<canvas id="game"></canvas>
<script type="application/json" id="project">${data}</script>
${localeData}<script>${engine}</script>
</body>
</html>
`
}
