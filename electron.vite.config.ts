import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'

// I tre pezzi dell'app:
// main     = finestra e file sul disco
// preload  = il ponte di sicurezza tra interfaccia e disco
// renderer = l'interfaccia (quella che vedi)
export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/main/index.ts') },
        // The voice model and its runtime are files on the disk with a native
        // library inside: they are loaded at runtime by name, never bundled.
        external: ['kokoro-js', /^@huggingface\//, 'onnxruntime-node', 'onnxruntime-common', 'phonemizer']
      }
    }
  },
  preload: {
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/preload/index.ts') }
      }
    }
  },
  renderer: {
    root: 'src/renderer',
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/renderer/index.html') }
      }
    }
  }
})
