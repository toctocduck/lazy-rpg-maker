// The web editor exports games the same way the desktop one does: it pastes the
// bundled engine into the HTML, or packs the cartridge engine into a .jsgame.
// Both are built to out/runtime, so the web build gets a copy of each next to
// itself to fetch at export time.

import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('out/renderer', { recursive: true })
await copyFile('out/runtime/gioco.js', 'out/renderer/gioco.js')
await copyFile('out/runtime/cartuccia.js', 'out/renderer/cartuccia.js')
console.log('out/renderer/gioco.js and cartuccia.js: the web editor can export games now')
