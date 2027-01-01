#!/bin/sh
# Concatenate the source parts into one self-contained page.
set -e
cd "$(dirname "$0")"
mkdir -p dist
{ cat src/head.html; sed '/^if (typeof module/d' src/core.js; cat src/draw.js src/game.js src/things.js src/wardrobe.js src/home.js src/place.js src/nestsky.js src/rooms.js src/play.js src/persona.js src/rare.js src/song.js src/path.js src/touch.js src/wishes.js src/hatchery.js src/pot.js src/intro.js src/days.js src/journey.js src/builds.js src/family.js src/compass.js src/story.js src/quest.js src/wild.js src/movers.js src/twoways.js src/weather.js src/crossings.js src/trials.js src/rules.js src/picnic.js src/road.js src/stickers.js src/trips.js src/bonus.js src/starfall.js src/garden.js src/hide.js src/starweave.js src/skyglide.js src/wander.js src/lgames.js src/berryswap.js src/pebblepile.js src/bubblepop.js src/lanternlink.js src/emberbounce.js src/kitetail.js src/peekaboo.js src/seedstar.js src/gloompeek.js src/pebbleputt.js src/brookhop.js src/windmoved.js src/grounds.js src/showers.js src/pond.js src/gardenplay.js src/visitors.js src/burrow.js src/village.js src/vbuilds.js src/fair.js src/evening.js src/gcottage.js src/requests.js src/adventure.js src/homescreen.js src/notes.js src/keep.js src/neighbours.js src/back.js src/app.js src/boot.js; } > dist/index.html
cp src/sw.js dist/sw.js   # the offline copy: served beside the page, not part of it
wc -c dist/index.html
