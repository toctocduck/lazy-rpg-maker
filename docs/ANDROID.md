# Running the editor on Android

The editor is an Electron app on desktop, but the interface is a web page and
talks to the system only through one small contract (`LazyApi` in
`src/shared/api.ts`). On Android that contract is implemented by
`src/renderer/src/web-bridge.ts`, and the whole page is wrapped in a WebView by
[Capacitor](https://capacitorjs.com/). No engine is ported: the same renderer
bundle Electron loads is the one the app serves.

```
Electron desktop          Android app
─────────────────         ─────────────────
preload exposes  ──►     web-bridge.ts installs the same
window.lazy (IPC)         window.lazy (browser APIs)
file dialogs (main)  ──►  file picker <input> / share sheet
userData on disk     ──►  localStorage + IndexedDB
<webview> for AI     ──►  sandboxed <iframe> (+ "open in browser")
application menu     ──►  the ☰ button in the top bar
```

## What works where

| Feature | Desktop | Web / Android |
| --- | --- | --- |
| Edit, play, export game HTML | yes | yes |
| Autosave, preferences | userData files | localStorage |
| Sampled bank (GM, ~22 MB) | downloaded to userData | downloaded to IndexedDB |
| Export game / project | save dialog | browser download / Android share sheet |
| Import project | open dialog | system file picker |
| AI helper dock | `<webview>` | sandboxed `<iframe>`, or "Open in browser" |
| Links | system browser | `@capacitor/browser` / `window.open` |

## Build the APK

Prerequisites: Node.js, JDK 17, Android Studio with the Android SDK
(platform 35). Then:

```sh
npm install
npm run android:sync     # builds out/renderer and copies it into android/
npm run android:open     # opens the project in Android Studio
```

In Android Studio: **Build > Generate Signed Bundle / APK** (a debug APK is
enough to try it: **Build > Build APK**, then install with `adb install`).

The Capacitor project lives in `android/`; `npx cap add android` created it,
re-running it is not needed unless the plugins change.

## Preview without a phone

```sh
npm run web            # builds out/renderer (with gioco.js beside it)
npx serve out/renderer # open http://localhost:3000
npm run test:web       # headless Chromium smoke test (playwright)
```

## Notes and limits

- The layout is the desktop one: on a phone, pan and pinch-zoom (the viewport
  allows it); a tablet is the comfortable size. Painting works with a finger
  (the canvas uses Pointer Events), right-click erase becomes the eraser tool,
  and the wheel zoom becomes pinch.
- Keyboard shortcuts (Ctrl+Z, F5…) have no keys on a phone; the same actions
  are on the toolbar and the ☰ menu.
- The sampled bank is fetched from the jsdelivr CDN on first use and kept in
  IndexedDB, so it survives the app being closed.
- The app id is `com.toctocduck.lazyrpgmaker`; change it in
  `capacitor.config.ts` before publishing.
- The launcher icon is drawn by `npm run icone` (`scripts/crea-icona.mjs`) on
  the same 16 by 16 grid as the app art, in the colours of
  `src/shared/palette.ts`: the desktop `build/icon.png` at 512, the launcher at
  every density in `android/app/src/main/res/mipmap-*`, and the adaptive
  foreground as the hero alone, transparent outside, over the dark set in
  `values/ic_launcher_background.xml`. Re-run it after touching the palette;
  `npm run dist:linux` and `dist:win` run it for you.
- The icon is 16 cells of drawing blown up with no filtering, so it stays sharp
  at 48 pixels; `node scripts/crea-icona.mjs --preview` writes the same drawing
  at 32, 48, 64 and 128 to `/tmp` to look at the small sizes.
