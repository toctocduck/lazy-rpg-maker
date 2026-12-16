import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The game engine, packed as one JavaScript file. It is what goes inside the
// exported HTML, so a game opens with a double click, with nothing to install
// and no other file beside it.
const here = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  build: {
    outDir: 'out/runtime',
    emptyOutDir: false,
    lib: {
      entry: resolve(here, 'src/web/index.ts'),
      formats: ['iife'],
      name: 'LazyEngine',
      fileName: () => 'engine.js'
    }
  }
})