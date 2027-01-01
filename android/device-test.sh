#!/bin/sh
# The debug app on an emulator or phone that adb can see: installed fresh, then driven by test/android.mjs.
set -e
cd "$(dirname "$0")/.."
mkdir -p "${SHOTS_DIR:-/tmp}"
adb uninstall io.flokr.glimmerkin >/dev/null 2>&1 || true
adb install android/app/build/outputs/apk/debug/app-debug.apk
node test/android.mjs
