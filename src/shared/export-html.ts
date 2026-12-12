// Turning a project into one HTML file you can double click.
//
// There is no build step for the player: the engine is already bundled as a
// single script (out/runtime/gioco.js) and gets pasted into the page together
// with the project data. One file, no dependencies, works offline.

import type { Project } from './doc'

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

/**
 * The whole game as one HTML page.
 *
 * `runtime` is the bundled engine, `project` what the player will actually see.
 */
export function buildGameHtml(project: Project, runtime: string): string {
  const data = escapeForScript(JSON.stringify(project))
  // Inside a <script> the sequence "</script" ends the block, even inside a
  // string. Escaping the slash keeps the JavaScript identical and the page intact.
  const engine = runtime.replace(/<\/script/gi, '<\\/script')
  const title = escapeHtml(project.name)

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  html, body { margin: 0; height: 100%; background: #0f1116; }
  body { display: flex; align-items: center; justify-content: center; overflow: hidden; }
  canvas { display: block; image-rendering: pixelated; }
</style>
</head>
<body>
<canvas id="game"></canvas>
<script type="application/json" id="project">${data}</script>
<script>${engine}</script>
</body>
</html>
`
}
