import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The engine as a cartridge: the same game loop, wrapped for a libretro core
// instead of a web page. It is copied into the .jsgame as index.js, so a
// handheld runs the same code a browser runs.
const here = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  build: {
    outDir: 'out/runtime',
    emptyOutDir: false,
    lib: {
      entry: resolve(here, 'src/web/core.ts'),
      formats: ['iife'],
      name: 'LazyCartuccia',
      fileName: () => 'cartuccia.js'
    }
  }
})
