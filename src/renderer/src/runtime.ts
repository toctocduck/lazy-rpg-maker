// Where the interface is running: Electron gives it a bridge through the preload
// script, a plain page (browser, or the Android app's WebView) installs its own.
// The user agent is the honest signal: Electron always carries its name in it.

export const isElectron: boolean =
  typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)

interface CapacitorLike {
  isNativePlatform?: () => boolean
}

/** True inside a Capacitor native app (the Android wrapper), false in a browser. */
export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false
  const cap = (window as unknown as { Capacitor?: CapacitorLike }).Capacitor
  return cap?.isNativePlatform?.() === true
}

/** A short name for the platform, for the about window. */
export function platformName(): string {
  if (isNativeApp()) return 'android'
  if (isElectron) return 'desktop'
  return 'web'
}
