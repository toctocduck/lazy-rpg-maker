import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Il motore di gioco, impacchettato in un solo file JavaScript.
// È quello che finisce dentro l'HTML esportato: così il gioco si apre con un
// doppio clic, senza installare niente e senza altri file accanto.
const here = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  build: {
    outDir: 'out/runtime',
    emptyOutDir: false,
    lib: {
      entry: resolve(here, 'src/web/index.ts'),
      formats: ['iife'],
      name: 'LazyGioco',
      fileName: () => 'gioco.js'
    }
  }
})