import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import pkg from './package.json'

// I tre pezzi dell'app:
// main     = finestra e file sul disco
// preload  = il ponte di sicurezza tra interfaccia e disco
// renderer = l'interfaccia (quella che vedi)
export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/main/index.ts') }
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
    // The web bridge shows the version in the about window; Electron reads it
    // from the app itself, so only the page build needs it baked in.
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version)
    },
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/renderer/index.html') }
      }
    }
  }
})
