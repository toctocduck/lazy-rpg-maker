// The web editor exports games the same way the desktop one does: it pastes the
// bundled engine into the HTML. The engine is built to out/runtime, so the web
// build (out/renderer) gets a copy next to itself to fetch at export time.

import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('out/renderer', { recursive: true })
await copyFile('out/runtime/gioco.js', 'out/renderer/gioco.js')
console.log('out/renderer/gioco.js: the web editor can export games now')
