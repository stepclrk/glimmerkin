#!/bin/sh
# Puts the game into the Android app: builds dist/index.html and copies it into the app's assets, with the game's
# typefaces taken from the app (assets/fonts/) instead of Google Fonts, so the app fetches nothing at all.
# Run before every Gradle build (CI and the release workflow do). The copy is ignored by git.
set -e
cd "$(dirname "$0")/.."
sh build.sh >/dev/null
out=android/app/src/main/assets/index.html
sed -e '/fonts\.googleapis\.com\|fonts\.gstatic\.com/d' \
    -e 's#^<title>Glimmerkin</title>$#<title>Glimmerkin</title>\n<link rel="stylesheet" href="fonts/fonts.css">#' dist/index.html > "$out"
if grep -q 'fonts\.googleapis\.com\|fonts\.gstatic\.com' "$out" || ! grep -q 'href="fonts/fonts.css"' "$out"; then
  echo "android/page.sh: the typefaces were not swapped for the app's own. Check the <head> of src/head.html." >&2
  exit 1
fi
wc -c "$out"
