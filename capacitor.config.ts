import type { CapacitorConfig } from '@capacitor/cli'

// The Android app is the editor itself, served from out/renderer: the same
// page Electron loads, with the web bridge in place of the preload script.
const config: CapacitorConfig = {
  appId: 'com.toctocduck.lazyrpgmaker',
  appName: 'Lazy RPG Maker',
  webDir: 'out/renderer',
  server: {
    androidScheme: 'https'
  }
}

export default config
