#!/usr/bin/env bash
#
# Builds the Android app on a machine that has nothing installed for it: Java,
# the Android SDK, the packages the app compiles against, and finally the APK.
# No sudo, and every step is skipped when it is already done, so running it a
# second time only rebuilds.
#
#   ./scripts/build-android.sh             the debug APK, into android/app/build
#   ./scripts/build-android.sh --install    the same, then pushed to the phone
#   ./scripts/build-android.sh --check      only says what is missing, downloads nothing
#
# Java: the system one if it is 21 or newer, otherwise Temurin 21 unpacked in
# ~/.local/opt/jdk21 (about 200 MB). 21 and not 17 because the Capacitor
# plugins compile with a Java 21 toolchain, and a 17 alone stops the build.
# SDK: the command line tools in
# $ANDROID_HOME, which defaults to ~/Android/Sdk, then platform 35 and
# build-tools 35. The first run also downloads Gradle 8.11.1.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
LOCAL_JDK="$HOME/.local/opt/jdk21"
TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-15859902_latest.zip"
JDK_URL="https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse"

INSTALL=0
CHECK=0

usage() {
  sed -n '3,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
  case "$arg" in
    --install) INSTALL=1 ;;
    --check) CHECK=1 ;;
    -h | --help) usage; exit 0 ;;
    *) echo "Unknown option: $arg. Try --help." >&2; exit 2 ;;
  esac
done

step() { printf '\n== %s\n' "$*"; }
note() { printf '   %s\n' "$*"; }
die() {
  printf '\nerror: %s\n' "$*" >&2
  exit 1
}

# The major number of a JDK, 0 when the command prints nothing it can read.
java_major() {
  local out version
  out="$("$1" -version 2>&1 || true)"
  version="$(printf '%s\n' "$out" | sed -n 's/.*version "\([^"]*\)".*/\1/p' | head -1)"
  [ -n "$version" ] || {
    echo 0
    return
  }
  case "$version" in
    1.*) version="${version#1.}" ;;
  esac
  printf '%s' "${version%%.*}"
}

command -v curl >/dev/null || die "curl is missing"
command -v unzip >/dev/null || die "unzip is missing"
command -v node >/dev/null || die "node is missing"

# 1. Java. Gradle 8.11 runs on 17 and up, the Android plugin 8.7 wants 17 and
# up, and the Capacitor plugin modules ask for a 21 toolchain: 21 satisfies all
# three, so 21 is what this script looks for.
step "Java 21 or newer"
if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/java" ] && [ "$(java_major "$JAVA_HOME/bin/java")" -ge 21 ]; then
  note "using JAVA_HOME: $JAVA_HOME"
elif [ -x "$LOCAL_JDK/bin/java" ] && [ "$(java_major "$LOCAL_JDK/bin/java")" -ge 21 ]; then
  note "using $LOCAL_JDK"
  export JAVA_HOME="$LOCAL_JDK"
  export PATH="$JAVA_HOME/bin:$PATH"
elif command -v java >/dev/null 2>&1 && [ "$(java_major "$(command -v java)")" -ge 21 ]; then
  system_java="$(readlink -f "$(command -v java)")"
  export JAVA_HOME="${system_java%/bin/java}"
  note "using the system JDK: $JAVA_HOME"
elif [ "$CHECK" = 1 ]; then
  note "missing: no Java 21 (would unpack Temurin 21 in $LOCAL_JDK)"
else
  note "no Java 21 on this machine, downloading Temurin 21"
  mkdir -p "$LOCAL_JDK"
  curl -fL --progress-bar -o /tmp/jdk21.tar.gz "$JDK_URL"
  tar -xzf /tmp/jdk21.tar.gz -C "$LOCAL_JDK" --strip-components=1
  rm -f /tmp/jdk21.tar.gz
  export JAVA_HOME="$LOCAL_JDK"
  export PATH="$JAVA_HOME/bin:$PATH"
  note "Java $("$JAVA_HOME/bin/java" -version 2>&1 | head -1) in $LOCAL_JDK"
fi

# 2. The command line tools, which are all the SDK needs to be installed and
# updated from a terminal.
step "Android SDK in $SDK"
SDKMANAGER="$SDK/cmdline-tools/latest/bin/sdkmanager"
if [ -x "$SDKMANAGER" ]; then
  note "command line tools already there"
elif [ "$CHECK" = 1 ]; then
  note "missing: command line tools (would unpack $TOOLS_URL)"
else
  mkdir -p "$SDK/cmdline-tools"
  curl -fL --progress-bar -o /tmp/sdk-tools.zip "$TOOLS_URL"
  unzip -q -o /tmp/sdk-tools.zip -d "$SDK/cmdline-tools"
  rm -rf "$SDK/cmdline-tools/latest"
  mv "$SDK/cmdline-tools/cmdline-tools" "$SDK/cmdline-tools/latest"
  rm -f /tmp/sdk-tools.zip
  note "command line tools installed"
fi

# 3. The packages: adb, the platform the app compiles against, its build tools.
if [ -x "$SDKMANAGER" ]; then
  export ANDROID_HOME="$SDK"
  export ANDROID_SDK_ROOT="$SDK"
  export PATH="$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$PATH"

  wanted=()
  [ -x "$SDK/platform-tools/adb" ] || wanted+=(platform-tools)
  [ -d "$SDK/platforms/android-35" ] || wanted+=("platforms;android-35")
  [ -d "$SDK/build-tools/35.0.0" ] || wanted+=("build-tools;35.0.0")

  step "Platform 35, build tools 35, platform-tools"
  if [ ${#wanted[@]} -eq 0 ]; then
    note "already installed"
  elif [ "$CHECK" = 1 ]; then
    note "missing: ${wanted[*]}"
  else
    note "installing ${wanted[*]}"
    # `yes` ends with a broken pipe once sdkmanager has every answer it wants.
    ( set +o pipefail; yes | "$SDKMANAGER" --licenses >/dev/null 2>&1 ) || true
    "$SDKMANAGER" --install "${wanted[@]}"
  fi

  # Gradle looks for the SDK here as well, which keeps the build working from
  # the terminal and from an IDE.
  if [ "$CHECK" = 0 ] && [ -d "$SDK/platforms" ]; then
    printf 'sdk.dir=%s\n' "$SDK" >"$ROOT/android/local.properties"
  fi
fi

if [ "$CHECK" = 1 ]; then
  printf '\nNothing downloaded. Run it again without --check to install what is missing.\n'
  exit 0
fi

[ -x "$SDKMANAGER" ] || die "the SDK has no command line tools, and the download was skipped"

# 4. The app itself: the renderer bundle, copied into the Android project, then
# the APK.
step "The app"
cd "$ROOT"
[ -d node_modules ] || npm install
npm run android:sync

step "The APK"
cd "$ROOT/android"
./gradlew --console=plain :app:assembleDebug

APK="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"
[ -f "$APK" ] || die "the build finished but there is no APK at $APK"
note "APK: $APK ($(du -h "$APK" | cut -f1))"

# 5. Onto the phone, when asked and when there is a phone to talk to.
if [ "$INSTALL" = 1 ]; then
  step "Install on the phone"
  command -v adb >/dev/null || die "adb is missing: it comes with platform-tools"
  devices="$(adb devices | awk 'NR > 1 && $2 == "device" { print $1 }')"
  [ -n "$devices" ] || die "no phone found: plug it in, allow USB debugging, then run adb devices"
  adb install -r "$APK"
  note "installed on $(printf '%s' "$devices" | tr '\n' ' ')"
fi

printf '\nDone.\n'
