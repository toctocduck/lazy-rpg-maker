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

One script does all of it, on a machine with nothing installed for Android and
without asking for a password:

```sh
./scripts/build-android.sh            # or: npm run android:build
./scripts/build-android.sh --check    # says what is missing, downloads nothing
./scripts/build-android.sh --install  # builds, then pushes to a connected phone
```

It installs Java 21 under `~/.local/opt/jdk21` when the machine has no 21,
unpacks the SDK command line tools in `~/Android/Sdk`, installs platform 35 and
build-tools 35, writes `android/local.properties`, builds the renderer, syncs
it into `android/` and runs Gradle. About 2.5 GB the first time, most of it
Gradle's own downloads; every later run skips what is already there.

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk` (about
4.4 MB): a debug build needs no keystore and no Play Store, it can be copied to
a phone and installed.

Java has to be 21 and not 17: Gradle and the Android plugin accept 17, but the
Capacitor plugin modules on this project ask for a Java 21 toolchain, and a
machine with only 17 stops with `Cannot find a Java installation ... matching
{languageVersion=21}`.

### Doing it by hand

The steps below are what the script does, for a machine where you prefer to
install things yourself.

#### 1. Java

```sh
sudo apt install -y openjdk-21-jdk-headless
java -version           # openjdk version "21..."
```

The Capacitor plugin modules ask for a Java 21 toolchain, so 21 is the version
to have. To keep it out of the system packages, Temurin 21 unpacks in the home
directory instead:

```sh
curl -L -o /tmp/jdk21.tar.gz \
  "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse"
mkdir -p ~/.local/opt/jdk21 && tar -xzf /tmp/jdk21.tar.gz -C ~/.local/opt/jdk21 \
  --strip-components=1
export JAVA_HOME="$HOME/.local/opt/jdk21"
export PATH="$JAVA_HOME/bin:$PATH"
```

#### 2. Command line tools

```sh
mkdir -p ~/Android/Sdk/cmdline-tools
curl -L -o /tmp/sdk-tools.zip \
  "https://dl.google.com/android/repository/commandlinetools-linux-15859902_latest.zip"
unzip -q /tmp/sdk-tools.zip -d ~/Android/Sdk/cmdline-tools
mv ~/Android/Sdk/cmdline-tools/cmdline-tools ~/Android/Sdk/cmdline-tools/latest
```

A newer build number may be on the download page; any of them works, the
folder just has to end up as `cmdline-tools/latest`.

#### 3. Path, licences, packages

```sh
cat >> ~/.bashrc <<'EOF'
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
EOF
source ~/.bashrc

yes | sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
```

#### 4. The app

```sh
npm run android:sync           # builds out/renderer and copies it into android/
cd android
./gradlew assembleDebug        # the first run downloads Gradle 8.11.1
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

`android/app/build/outputs/apk/debug/app-debug.apk` is the file to copy to a
phone: a debug build needs no keystore and no Play Store.

## A signed release, when it is time to publish

```sh
keytool -genkeypair -v -keystore ~/lazy-release.jks -alias lazy \
  -keyalg RSA -keysize 2048 -validity 10000
cd android && ./gradlew assembleRelease
"$ANDROID_HOME"/build-tools/35.0.0/zipalign -p -f 4 \
  app/build/outputs/apk/release/app-release-unsigned.apk /tmp/lazy-aligned.apk
"$ANDROID_HOME"/build-tools/35.0.0/apksigner sign --ks ~/lazy-release.jks \
  --out lazy-rpg-maker.apk /tmp/lazy-aligned.apk
```

Keep `lazy-release.jks` and its password somewhere safe: Play refuses an update
signed with a different key.

## With Android Studio instead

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
npm run web            # builds out/renderer (with engine.js beside it)
npx serve out/renderer # open http://localhost:3000
npm run test:web       # headless Chromium smoke test (playwright)
```

## Notes and limits

- The layout follows the window, not the device. A tablet in landscape keeps
  three columns with the map in the middle; in portrait the map takes the whole
  width on top and the palette and the card sit under it in bands of their own,
  each one scrolling inside itself. Nothing overlaps and nothing is hidden.
- One finger paints on the map (the canvas sets `touch-action: none`, or the
  browser would take the drag for a page scroll) and two fingers pinch to zoom,
  because a tablet has no wheel. The right button has no equivalent on glass, so
  the tools gained an **Erase** button, which paints grass exactly as the right
  button does.
- Everything meant for a finger is at least 36 px tall when the primary pointer
  is coarse: the view tabs, the scene bar, the tools and the small buttons.
- **Export** works on the tablet too, and all three shapes go through the share
  sheet: the HTML page, the phone page, and the `.jsgame` cartridge (handed over
  as one file, ready for a handheld library). Nothing is written to a folder you
  have to find afterwards: the sheet is where you choose where it goes.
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
  foreground as the mascot alone (the yellow ball with the closed eyes),
  transparent outside, over the dark set in
  `values/ic_launcher_background.xml`. Re-run it after touching the palette;
  `npm run dist:linux` and `dist:win` run it for you.
- The icon is 16 cells of drawing blown up with no filtering, so it stays sharp
  at 48 pixels; `node scripts/crea-icona.mjs --preview` writes the same drawing
  at 32, 48, 64 and 128 to `/tmp` to look at the small sizes.
