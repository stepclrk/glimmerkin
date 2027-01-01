# Glimmerkin master spec

This file is the sole canonical spec for Glimmerkin. Decisions made in chat, on the kickoff board or in a
pull request are folded back into it the same day.

Status: draft for review, 11 November 2026. Decisions folded in the same day: Cloudflare Tunnel in front,
Docker port 7777, install by README command. 4 December 2026: a shut Neighbours button is greyed out and says why when tapped (4.4.29), and then every switched-off sheet button (4.1.2). 12 November 2026: the home screen (section 5, Pages). 14 November 2026: new builds reach a copy left open.
13 November 2026: a new generation (4.4.8), designed, then built the same day. 13 November 2026: sign-up opened
to anyone, with no invite code (sections 2, 3, 5 and 8), and a guest sees a sign at the nest (section 5).
14 November 2026: journey errands and each journey's own order of regions (4.4.2), so no two journeys ask the
same things. 19 November 2026: using what you carry (4.4.10): a tool that would help glows, treasure vaults and locked worlds. 20 November 2026: every lock the only way through, the double moon gate, a card the first time each lock is met; two-step puzzles (the sunken chest and the dark cave); keepsakes at work (the chime door, the starfruit shrine, banners); more from what you carry (clover berries, the ember ring's courage, chime rest, decoration sets, starfruit for littles, selling spares). 20 November 2026: the story of the glooms (4.4.11), Glimmer village (4.4.12) and notes from the nest (section 5). 28 November 2026: fewer eggs and tools (4.4.6): about one quest in six finds an egg, down from one in two, and a chest seldom holds a tool the player already has three of. Both are rolled from numbers of their own, so the rest of every world is as it was. The requests board (4.4.13). The picnic basket (4.4.14). The hatchery (4.4.15). Big builds (4.4.16). 2 December 2026: rooms of the nest (4.3.7). Personalities for littles (4.3.8). Hidden littles and the Littles book (4.3.9). The nest's song (4.3.10). Grown-up paths (4.3.11). Neighbours (4.4.29), lifting the non-goal on gifting.

## 1. Overview

Glimmerkin is a creature-care and quest game. The player looks after one creature, a Glimmerkin, and takes it
and its follower creatures, the littles, through portals into worlds that are generated fresh every time.

**The game is the product, and it is already designed and built.** It runs today as a single self-contained
web page. This project moves that game, unchanged, onto Flokr's own server at `glimmerkin.flokr.io` and adds
the smallest account layer that lets players keep their creature on any device.

Two rules follow from that and govern every decision below:

1. **The game ships as it is.** Section 4 records the game as built. Nothing in the move redesigns, reskins
   or rebalances it. A change to the game is its own pull request with its own reason.
2. **Nobody meets a sign-in screen before they can play.** A visitor can be stroking a creature within one
   tap. Accounts exist to save progress, never to gate play.

## 2. Users

| Who | What they do | What we hold about them |
| --- | --- | --- |
| Player | Plays as a guest or signs in; a few dozen at most, some of them children | A username, a password hash, one save |
| Owner (Stephen) | Resets passwords, removes accounts | The same, with the owner role |

Anyone can create an account; no invite code is needed. The game is free, with no adverts and no purchases.
Glimmerkin is a passion project and a showpiece for Flokr, not a commercial product.

## 3. Scope

### MVP

1. The game served at `https://glimmerkin.flokr.io`, playing exactly as it does today.
2. Guest play with no account: the save lives in the browser.
3. Accounts with a username and password, open to anyone. (Invite-only until 13 November 2026.)
4. One save per account in the database, loaded on any device the player signs in on.
5. A guest's creature moves into the account when they create one. A save exported from the Claude-hosted
   version imports the same way.
6. An owner page: see the players, reset a password, remove an account.
7. A nightly, encrypted database backup kept off the server.

### Non-goals

- Multiplayer, trading, chat or leaderboards. (Gifting between neighbours was added on 2 December 2026, 4.4.29: visits
  and one gift a day (berries, seeds, spares or a picture), between players who chose each other, with no free text.)
- Payments, adverts or analytics.
- Email addresses, real names or any other personal detail.
- Phone apps. Glimmerkin stays a web page. A phone can keep that page on its home screen (section 5).
- New game content as part of the move.

### Success metric

Within four weeks of going live: 10 players have accounts, 5 of them play on three or more separate
days in one week, and no save is lost. If this is missed, work stops at the MVP.

## 4. The game, as built

This section describes what exists in `src/`. It is a record, not a proposal.

### 4.1 Shape of the code

One page with no runtime dependencies. Everything is drawn on a canvas in code; there are no image or sound
files. The only outside resource is two Google Fonts (Mystery Quest, Nunito). `build.sh` concatenates the
source parts below into `dist/index.html`.

| File | Responsibility |
| --- | --- |
| `src/head.html` | Page shell, styles, HUD markup |
| `src/core.js` | Random numbers, data tables, world generator, pathfinding. No DOM; runs in Node |
| `src/draw.js` | Procedural drawing of creatures, tiles, items and enemies |
| `src/game.js` | Shared state, saving, sound, particles, icons, sheets |
| `src/things.js` | Tools, charms, toys, decorations, rare finds, the trader, the journal |
| `src/wardrobe.js` | Dressing up: the costumes, how they are drawn, and the wardrobe |
| `src/home.js` | The nest: care, feeding, decorations, nest music |
| `src/play.js` | Nest play: the favourite spot and the other ways to be with the Glimmerkin and the littles |
| `src/persona.js` | Personalities of littles: what they say, favourite worlds, squabbles and making up |
| `src/rare.js` | Hidden littles: rare forms decided at hatching, how they look, and the Littles book |
| `src/song.js` | The nest's song: each kind's line, who sings, when it plays |
| `src/path.js` | Grown-up paths: what a little has done, the path it grows into, its gift and what it wears |
| `src/wishes.js` | The creature's daily wishes |
| `src/intro.js` | The gentle start: what opens after how many quests, and the news for returning players |
| `src/days.js` | Things that follow the calendar: today's world, the seasons, December's gifts |
| `src/journey.js` | The journey: regions in order, their errands and bosses, nest pieces and the map |
| `src/family.js` | A new generation: the starlit egg, hatching it, the elder at the nest, the six-form crest and the family tree |
| `src/compass.js` | The form compass: the race between the Mythic forms, the Prismheart's checklist, the heads-up one level before Mythic and the form each portal pulls towards; learning forms, the circles and the hall of forms |
| `src/story.js` | The story of the glooms: its six chapters, who tells them, calming, and the journal's part |
| `src/village.js` | Glimmer village: the elders' cottages, their roles, and drawing and tapping the village |
| `src/quest.js` | Quests: walking, sending littles, tools, bosses, results |
| `src/trials.js` | Trials: the arch's sheet, the rune lock's tries and marks, winning and sealing, drawing the arch and the carved stones |
| `src/wild.js` | Wild worlds: the view that follows the Glimmerkin, the map in the top panel, the edge chevrons and the rest spot |
| `src/movers.js` | Things that move: the wandering gloom's steps, the rolling boulder, the lost little found, and drawing them |
| `src/pot.js` | The cooking pot: recipes, cooking, mush, eating treats and their good on the next quest |
| `src/pond.js` | The pond: a Tide little diving once a day, the frog family over the days |
| `src/showers.js` | Rain showers in the garden: when they fall, watering every bed waiting, the rainbow over a hidden place |
| `src/place.js` | Put things where you like: keepsakes, lanterns and wind chimes held and moved in the nest |
| `src/rooms.js` | Rooms of the nest: the store and the sleeping nook beside it, going between them, and littles wandering there |
| `src/nestsky.js` | Weather at the nest: the weather of each two hours, rain and leaves, snow-littles, wind, the rainbow |
| `src/gcottage.js` | The glooms' cottage: calmed glooms living in the village after the last chapter |
| `src/evening.js` | Evenings at the fire: a beat tapped on open ground, the village singing along, a proper song |
| `src/fair.js` | The Saturday fair: the tent, the contest of the weekend, the villagers' entries, rosettes, and the flower show |
| `src/vbuilds.js` | Village builds: the well, the bakery, the workshop and the bandstand, bought and used |
| `src/twoways.js` | Two ways out: the quick portal, asleep or awake, and the far way's doubled bright finish |
| `src/weather.js` | Weather for a visit: rain filling the dry hollow, fog, wind's gusts, and drawing them |
| `src/rules.js` | Each world type's own rule, at play: clocks, drawing, taps |
| `src/bonus.js` | Bonus worlds: the secret door, going in and coming back, what every bonus world shares |
| `src/starfall.js` | The bonus world Starfall |
| `src/garden.js` | The bonus world Night garden |
| `src/hide.js` | The bonus world Hide and seek |
| `src/starweave.js` | The bonus world Starweave, and the kept constellations drawn over the nest |
| `src/skyglide.js` | The bonus world Skyglide |
| `src/wander.js` | The bonus world Wanderlings |
| `src/emberbounce.js` | The little game Ember Bounce |
| `src/kitetail.js` | The little game Kite Tail |
| `src/peekaboo.js` | The little game Peekaboo |
| `src/seedstar.js` | The little game Seed to Starfruit |
| `src/gloompeek.js` | The little game Gloom Peek |
| `src/pebbleputt.js` | The little game Pebble Putt |
| `src/brookhop.js` | The little game Brook Hop |
| `src/windmoved.js` | The little game What the Wind Moved |
| `src/lgames.js` | Little games: the daily ask, playing in the bonus world's frame, what it pays, and playing at any time from the journal's page or a little's sheet |
| `src/berryswap.js` | The little game Berry Swap |
| `src/pebblepile.js` | The little game Pebble Pile |
| `src/bubblepop.js` | The little game Bubble Pop |
| `src/lanternlink.js` | The little game Lantern Link |
| `src/grounds.js` | The garden: walking, planting, tending, flowers |
| `src/gardenplay.js` | Play in the garden: littles at play, things that answer a tap, and hide and seek |
| `src/visitors.js` | Visitors in the garden: who comes, drawing them, watching them, and the visitor book; flower crowns |
| `src/hatchery.js` | The hatchery: berries choose what an egg hatches |
| `src/builds.js` | Big builds: the mooring post, the observatory and the lantern tower |
| `src/picnic.js` | The picnic basket: berries packed in Where to?, given to littles for sparks in a quest |
| `src/requests.js` | The requests board: three requests a day, favours, and what favours buy |
| `src/homescreen.js` | On the hosted site, the offer to keep the game on a phone's home screen |
| `src/notes.js` | On the hosted site, notes from the nest: the switches, and the list of what is coming for the service worker |
| `src/back.js` | On the hosted site, the back button: one step back through the game, and out only from the nest |
| `src/boot.js` | Sizing, input, frame loop, start-up |

### 4.1.1 Sound

Every sound is a short synthesised tone (`sfx` in `src/game.js`), and the nest's music box plays notes the same way.
One setting, `S.sound` in the save, turns all of it on or off.

**The sound button.** One button (`#btn-sound`, a ♪) sits in the top right corner of every screen: the nest, quests,
bonus worlds, little games, the garden and Glimmer village. It floats above the HUD and above any open sheet or
the dimmed screen behind one, so it can be pressed at any moment without closing what is open. On the nest it sits at
the end of the HUD's top row, in a gap kept for it beside How to play; on the other screens the world's name and the
line under it stop short of it. Off, it shows a stroke through the note.

A press turns sound off or on and says so in a toast ("Sound off", "Sound on"). Off stops the audio at once, so a tone
already playing is cut short; on starts it again and chirps. The choice is part of the save, so it holds in the home
screen app, offline, after a reload and on another device with the same account. New saves start with sound on.

### 4.1.2 Sheets

Menus, lists and messages rise from the bottom as a sheet (`openSheet` in `src/game.js`), at most 78% of the screen
tall, over a dimmed screen. Tapping outside the sheet closes it.

**The title bar.** A sheet that opens with a title keeps it in a bar at the top while the sheet scrolls, with a round
close button (✕) on the right that does what tapping outside does. The sound button floats above, in the screen's own
corner, so the two never meet.

**The bottom row.** A sheet's last row of buttons (Done, Got it, Back to the nest and the like) stays pinned to the bottom
of the sheet over a soft fade, so it is in reach without scrolling to the end.

**Toasts.** A toast shown while a sheet is open sits just above the sheet's top edge, never over its title.

**Buttons that cannot be used yet.** Every switched-off button on a sheet is greyed out (`.btn:disabled`,
`.pick:disabled`, and the cards' `.off`). Where the reason is not already written beside it, the button stays tappable
and a tap says why in a toast instead of doing nothing (`btnAttrs` and `lockedAttrs`, `.btn.locked`): Cook it in the
cooking pot ("Put three berries in the pot first. 2 more to go."), Enter at the flower show, Set the berries in the
hatchery, Play copy me ("Copy me needs two littles on the nest."), a village build or a bakery treat that costs more
stardust than there is ("The well costs ✦ 100, and you have ✦ 40."), each trial's try button (three runes or berries
first, or no way to the arch yet), and the Neighbours buttons (4.4.29). Buttons that only wait a moment, such as Undo,
Start again and Empty it, are greyed out without a toast. Added 4 December 2026.

Decided 3 December 2026, from a review of every menu and text screen at phone sizes.

### 4.2 The Glimmerkin and its care

The player has one Glimmerkin at a time, with three needs, each 0 to 100. There is no way to lose it. A Glimmerkin
that has done everything can hand on to its child and stay at the nest as an elder (4.4.8).

| Need | Falls | Rises |
| --- | --- | --- |
| Belly | 1 point every 6 minutes | A berry gives 18; a starfruit gives 25 |
| Joy | 1 point every 4 min 40 s; each toy owned slows this by a quarter | Stroking gives 1.3 per 34 px of finger travel; a berry gives 3 |
| Rest | A quest costs 25 | 1 point a minute awake, 1 point every 4 seconds asleep |

Time away counts, capped at 10 hours, and never takes Belly or Joy below 8.

The three meters sit at the top of the nest. A number under 30 turns rose. The Joy and Belly meters carry a notch at
60, where the extra spark and Rally begin (4.3, Mood).

**Ready to travel.** A quest needs 25 Rest, which it takes as the party sets out. Below that, Where to? still opens,
its portals are greyed out, and it says how much Rest there is. While the Glimmerkin is awake it offers "Put to bed",
which closes the sheet and puts it to sleep, saying about how long until it can travel (25 less its Rest, at the
sleeping rate, chime stones included). While it sleeps, Where to? opens as usual: below 25 it says how long is left,
and from 25 on choosing a portal wakes it and sets off. The garden still needs it awake. What's new (news version 33)
tells of the notch and of this.

The creature changes in three ways:

- **Bond.** Stardust earned raises its bond level. It grows through four forms: Hatchling, Fledgling at
  level 3, Wanderer at level 6, Mythic at level 10.
- **Diet.** There are six berries, one per element. What it eats shifts its colour and adds that element's
  feature (a flame, a leaf sprout, a halo and so on).
- **Starfruit.** Each one eaten leaves one of eight permanent marks.
- **Mythic form.** At bond level 10 it becomes one of six Mythics, and then keeps learning the others (4.2.3):

  | Element | Mythic | Looks |
  | --- | --- | --- |
  | Ember | Sunflare | A mane of living flame |
  | Tide | Tidecaller | Fins and a cresting wave |
  | Stone | Cairnheart | Stone horns and crystal plates |
  | Bloom | Wildcrown | A crown of flowers and leaf wings |
  | Gale | Skydancer | Great wings that keep it aloft |
  | Glow | Starlantern | Orbiting lights and glowing antennae |

  The element with the highest pull wins: 1 for every berry of it ever eaten (`pet.ate`), 3 for each point of
  recent diet, and 2 for every visit to its world type. A tie goes to the element the creature's seed favours.
  A seventh form, the Prismheart, opens once the family has had all six (4.4.8.2), and three more are only learnt,
  making ten in circle one (4.2.4).
  Until then the journal and the form compass (4.2.2) say which form it leans towards. A save that was already Mythic before forms
  existed is given its form, from the same pull, when it loads. The HUD shows the form's name in place of
  "Mythic".

### 4.2.1 Wishes

The Glimmerkin wants things, up to three a day. A wish shows as a glowing thought bubble beside it whenever no
need is low; tapping the bubble says what it wants and how to grant it. A wish is one of:

| Wish | Granted when |
| --- | --- |
| A particular berry | That berry is fed to it. Berries already in the pantry are chosen first |
| A trip to a world type | A quest in that world type is finished. A portal to it stays on offer until then |
| A game with a toy | That toy is tapped in the nest. Only offered once a toy is owned |
| To take a little on a quest | A quest is finished with that little in the party |
| A long cuddle | It has been stroked 24 times |

Granting a wish adds 4 + 3 × bond level to the bond (not to the stardust wallet) and 8 Joy. The next wish
appears 90 seconds later. Each wish is rolled from the local day and the creature's seed and saved with the creature
(`wish` in the save). The journal counts wishes granted.

### 4.2.2 The form compass

The first form a Glimmerkin takes is decided at bond level 10, and the rest are learnt one at a time afterwards
(4.2.3). The form compass shows the race before it is decided, and what is still to learn after.

- **Opening it.** Tapping the stage in the top panel ("Gen 3 · Wanderer · Lv 9") opens "Mythic forms" at any time.
  The journal's Mythic forms section has a button, "The form compass", that opens it with "Back to the journal".
- **Before Mythic** it says the bond level, which form it leans towards and whether the family has it, and how many
  of the six the family has. Then the six forms, strongest pull first, each drawn as the Glimmerkin would look in
  that form, with a bar for its pull against the leader's. The leader says how far ahead it is. Each other form says
  how far behind it is and, unless the family has it, the fewest of its berries alone and the fewest visits to its
  world type alone that would take the lead ("2 Pebblenuts, or 4 Stonesong worlds, would take the lead"), worked
  out by feeding and visiting forwards with the same pull (4.2), up to 60 of each.
- **The Prismheart.** For a Glimmerkin that can become one (4.4.8.2) it adds a checklist of the three conditions,
  each ticked when met: every kind eaten at least 4 times (naming the least eaten), the least-eaten kind at least
  three quarters as often as the most (with how many more it needs), and every world type visited (naming those left).
- **After Mythic** it names the worn form and shows learning more forms (4.2.3). Both views end with the forms the
  family has, each with the Glimmerkin that first brought it home.
- **One level to go.** The first time the Glimmerkin is at bond level 9 or more and not yet Mythic, a sheet at the
  nest with nothing else open names the form it would become and whether the family has it, with "The form compass"
  and "Good". It comes straight after the level is reached at the nest, or after the quest, or at start-up, once
  per Glimmerkin (`pet.nine`).
- **Where to?** From bond level 6 until it is Mythic, each portal card (today's world included) has a line in its
  world's colour naming the form that world pulls towards, with "(leaning)" for the leader and "(the family has it)".

How it works says where to find the compass. What's new (news version 93) tells of it.

### 4.2.3 Learning more forms

A Mythic Glimmerkin keeps learning forms, so the family collects them faster than one a generation.

- **Its first form** comes at bond level 10 from the pull (4.2), as before. Counting for the next form starts then.
- **Another of the six** is learnt once, since the last form it learnt, it has eaten 12 of that form's berries and
  visited its world type 3 times. Counting starts again from zero for every form each time one is learnt, so forms
  come one at a time, about one every four to six quests.
- **The Prismheart**, for a Glimmerkin that can become one (4.4.8.2), is learnt once its three conditions hold over
  its whole life, so a Glimmerkin that missed a world type before level 10 can still learn it later.
- **A new form** sheet comes at the nest with nothing else open, straight after the berry that made it ready, or
  after the quest, or at start-up. It shows the Glimmerkin in the new form, says whether the form is new to the
  family, and offers "Keep the <worn form>" and "Wear it". When more than one form is ready, one the family lacks
  comes first.
- **Wearing a form.** The compass (4.2.2) lists the forms it has learnt; tapping one wears it. The worn form is
  `pet.form`, so the look, the top panel, pictures, the nest's song, rare littles and the village follow it. An elder
  keeps the form it wore last and every form it learnt.
- **The compass** after Mythic shows the forms learnt, then the forms still to learn, ready ones first, then those
  the family lacks, each with its berries and visits so far ("8 of 12 Pebblenuts · 2 of 3 Stonesong worlds") and a
  bar, and the Prismheart's checklist when it applies.
- **Where to?** For a Mythic, a portal to a world type whose form it has not learnt says "Learning the <form>: N of
  3 visits" until the visits are done.
- **The family** counts every form any Glimmerkin learnt: the crest (4.4.8.1), "Forms in the family" and who first
  brought each form home.

Saved on the Glimmerkin as `forms` (every form learnt, in order) and `since` (`at`, `ate` and `visits` when the last
form was learnt), and on an elder as `forms`. An older Mythic save gets `forms` of its one form and starts counting
at load. What's new (news version 94) tells of it.

### 4.2.4 Circle one: ten forms

Mythic forms come in circles of ten. Circle one is the six forms, the Prismheart and three forms that are only ever
learnt (4.2.3), never taken at bond level 10:

| Form | Learnt with, since the last form it learnt | Looks |
| --- | --- | --- |
| Moonwhisker | 4 quests finished at night (9 pm to 5 am) | A silver coat, a crescent on its brow, twinkling stars and a soft glow |
| Stormmane | 4 quests finished in a world with weather (4.4.21) | A mane of storm cloud with a flicker of lightning |
| Hearthkeeper | 5 quests finished with two littles in the party who are friends | Small hearts in warm colours circling it |

- **Counting.** Each successful quest adds to `j.qNight`, `j.qWeather` and `j.qFriends`; the Glimmerkin's `since`
  keeps their values when it last learnt a form. The compass shows each as "N of 4 quests finished at night", and
  Stormmane's says weather comes after fourteen quests until it does.
- **The Prismheart** opens to every Glimmerkin once the family has all six forms, whenever it hatched, both as a
  first form at bond level 10 and as one learnt later.
- **The compass** is headed "Mythic forms · circle one" (until a later circle opens, 4.2.6) and counts the family's forms out of ten. Before Mythic it
  ends with the four forms "Learnt later", in silhouette until the family has them.
- **Circle one complete.** The first time the family has all ten, a sheet, "Circle one is complete", names the
  Glimmerkin that finished it and shows the ten forms, each with the Glimmerkin that first brought it home, and the
  family is given 300 stardust, a gem for the crest and the circle sash (4.2.5). It comes at the nest when nothing else is open, after the six-form crest's moment
  if both are due. Saved as `circles`, a list with one entry per completed circle: `at`, `by`, `form` and `told`.

What's new (news version 95) tells of the three new forms.

### 4.2.5 Rewards for forms, and the hall of forms

- **A form new to the family** gives 40 stardust, the moment it is taken at bond level 10 (said in the toast) or
  learnt (a card on the "A new form" sheet). When and by whom it came is kept in `formAt`, by form. Forms the family
  had before this was added give nothing and have no date.
- **The bunting.** Once the family has a form of circle one, a string of ten pennants hangs across the sky of the
  nest, just under the rooms' names (or the top panel before the rooms open), one for each form of the circle in
  order: filled in the form's colour when the family has it, a dashed outline when not. The Prismheart's pennant
  turns through every colour.
- **The hall of forms.** On the wall of the sleeping nook (4.3.7), between the two rows of hammocks, a frame for
  each form of the circle, holding the Glimmerkin that first brought it home drawn in that form, or a question
  mark. Tapping the wall opens "The hall of forms": circle one's count, then a frame for each form with the
  Glimmerkin's name and the date it came, or, for one still to find, how it is reached. The compass and the
  six-form crest's sheet each have a button, "The hall of forms", with a way back.
- **Finishing a circle** also puts a gem in the middle of the crest in the top panel, and gives the circle sash for
  the wardrobe (4.4.9): a gold sash with a jewel of each form of circle one.

The first circle's sheet (4.2.4) names the whole gift. What's new (news version 96) tells of the bunting and the hall.

### 4.2.6 Circles after the first

Finishing a circle opens the next. Circle one is fixed (4.2.4); every circle after it is ten forms built in code from
the nest's seed (`S.nestSeed`, so a new generation keeps them) and the circle's number, by `genCircle` and
`genCircles` in `src/core.js`. Nothing about them is stored: the same nest always builds the same circles, and the
save only names a form by its id, `g<circle>.<slot>`, such as `g2.3`.

- **A circle** has a name from a fixed list (such as "the Mistborn circle"), never the same twice in a nest; after
  sixteen circles a name gets a number.
- **A form** has a name made of two parts from fixed word lists (such as Thornwing or Brookmane), never one of
  circle one's names, never one already used in the nest, and never containing a word on the avoid list. Its look
  is four parts: a coat (spotted, striped or smooth), a head (curling horns, branching antlers, a feathered crest, a
  pointed crown, a halo or glowing antennae), a back (wide wings, trailing plumes, back fins or nothing) and what
  goes round it (circling lights, falling petals, drifting snowflakes, rising sparks or rings of light), with two
  colours. Any two forms of a circle differ in at least two of the four parts. Its description, as on the "A new
  form" sheet, names the head, back and what goes round it.
- **Learning one.** A later form is only ever learnt (4.2.3), never taken at bond level 10, and only once its circle
  is open. Each needs two different things, counted since the Glimmerkin's last form, and no two forms in a circle
  need the same pair:

  | Thing | Amount |
  | --- | --- |
  | Berries of one kind eaten | 8 to 12 |
  | Visits to one world type | 2 or 3 |
  | Quests finished at night, in weather, or with friends in the party (4.2.4) | 3 or 4, 3 or 4, 3 to 5 |
  | Trials won (4.4.17) | 1 or 2 |
  | Little games played (4.3.3), counted from `j.games` | 3 to 5 |

  The Glimmerkin's `since.q` keeps the trials won and games played as well; an older save starts counting them at
  load.
- **The compass** is headed with the newest open circle ("Mythic forms · circle two") and counts the family's forms
  in it ("N of the 10 forms in circle two, the Mistborn circle"). Learning next lists the later forms with both
  counts, such as "3 of 8 Emberberries · 1 of 2 trials won". Where to? marks a world type whose visits a form still
  needs, "Learning the <form>: N of M visits".
- **The bunting and the hall's wall** show the newest open circle. The hall of forms has a section for each open
  circle, newest first, each with its count.
- **A circle complete.** The first time the family has all ten forms of a later circle, "Circle two is complete"
  names the Glimmerkin that brought the last of them, shows the ten, gives 300 stardust, and says which circle has
  opened next: "Circle three has opened: the <name> circle". A new entry goes on `circles`. The sash and the crest's
  gem come with circle one only.

What's new (news version 97) tells of it. `test/forms.test.js` checks 10,000 circles from 2,000 nests: ten forms
each, every one learnt with two real things in fair amounts, no pair repeated in a circle, looks apart, names unique
in the nest and kind, and the same circles every time. `test/circles.py` plays circle two in the browser.

### 4.2.7 Gifts from forms

The form the Glimmerkin wears gives a small gift at the end of every successful quest, added to what it brings home
and said in a line of its own on the results sheet ("Sunflare's gift: 2 more Emberberries from the Emberfall
world."). Nothing changes inside a world, so generated worlds are the same as before. A failed quest gets nothing.

| Form | Gift |
| --- | --- |
| Each of the six | 2 more of its berries after a quest in its world type |
| Prismheart | 1 more berry of the world's kind after any quest |
| Moonwhisker | 6 more stardust for a quest finished at night |
| Stormmane | 6 more stardust for a quest finished in weather |
| Hearthkeeper | 6 more stardust for a quest finished with friends in the party |
| A later circle's form (4.2.6) | Goes with the first thing it is learnt with: berries or visits of a kind give 2 more of that berry after a quest in its world type; quests at night, in weather or with friends give 6 more stardust for such a quest; trials or games give 3 more stardust for every quest |

The compass lists what each learnt form gives under "What each gives", the worn one marked, and the "A new form"
sheet says what the new one gives ("Worn, it gives …"). What's new (news version 98) tells of it.

### 4.3 Littles

Littles are follower creatures. A player holds up to 8 and takes up to 3 on a quest. Each is drawn uniquely
from its seed.

The nest holds 8 littles and eggs together (`NEST_ROOM`), and the burrow in the garden 8 more once it is dug
(`BURROW_ROOM`, see 4.4.7). Every place that gives an egg asks one check, `eggRoom`, which counts the eggs a quest has
found but not yet brought home, and `keepEgg` puts the egg in the nest, or in the burrow when the nest is full. When
both are full, an egg turns into stardust as before, and the line says "The nest and the burrow are full".

| Kind | Species | Clears | Perk |
| --- | --- | --- | --- |
| Ember | Cinderkit | Bramble walls | Fights cost 1 spark less |
| Tide | Puddlefin | Deep pools | Dewdrops restore 2 sparks, not 1 |
| Stone | Pebblit | Boulders | Carries one extra spark |
| Bloom | Sproutling | Chasms | Berries count double |
| Gale | Zephyrmoth | Storm clouds | Flies to fetch anything in sight |
| Glow | Lanternbug | Shadow veils | Marks what blocks the way to the portal |

**Littles together.** Three blockers need two littles at once, one of each kind, for 1 spark each, or one
twin little with both kinds, for 2 sparks:

| Blocker | Pair | Skill | Most often in |
| --- | --- | --- | --- |
| Fog bank | Ember and Tide | Steam | Tidehollow, Emberfall |
| Root-bound stones | Stone and Bloom | Uproot | Mossroot, Stonesong |
| Singing crystal | Gale and Glow | Shatter | Gloamglass, Cloudspire |

Once littles together have opened (the fifth quest, see 4.4.3), a world puts one pair blocker on the way to the portal (55% of worlds) when the
party can clear it: two littles whose main kinds make the pair, or a twin with both kinds that is the only
little of its main kind (so the sparks budgeted are surely its own). The pair's sparks come out of the same
budget as every other blocker, and the world type's own pair is chosen first. About one optional blocker in
seven is a pair blocker, guarding loot. The party sheet says which pair skills the chosen three can use, and
the journal counts each skill used. The generator test gives one little in five a second kind and clears pair
blockers by the same rules.

**In the nest.** The party stands on the nest beside the Glimmerkin: one either side of it and one at its front right,
where it never hides them (4.3.12). Littles who are resting sit on four
small floating perches beside and below the isle: one to a perch first, then two, the two lower perches
filling first, so no little stands in front of another. A little that changes place leaps across. Eggs wait
in a cradle that hangs from the front of the nest, three to a row; a finger rubs them there to warm them.

**Playing with littles.** A finger stroked over a little makes it happy, with a heart every 34 px. One tap
names it and its personality, and it says something (4.3.8); two quick taps make it show off its kind's trick: a Cinderkit puffs a flame, a
Puddlefin blows a bubble, a Pebblit stamps the ground, a Sproutling bursts into flowers, a Zephyrmoth loops
the loop and a Lanternbug lights up. A twin takes turns with its two kinds. None of this changes play.

**Carrying.** Pressing on a little for 0.45 seconds without moving picks it up, and glowing rings mark the
three places in the party. Put down on the nest, it joins the party; when the party is full it takes the
place of the nearest of the three, who goes to rest. Put down anywhere else, a party little rests, unless it
is the only one. Put down on the Glimmerkin, the two have a cuddle. The party picker in Where to? and in
Littles still works as before.

**Treats.** A berry dragged from the pantry onto a little is a treat. Its own kind's berry (either kind, for a
twin) is its favourite and gives it 3 experience; any other berry gives 1. A little takes up to three treats a
local day (`treats` on the little: `day` and `n`). A treat does not feed the Glimmerkin; a berry dragged onto
the Glimmerkin feeds it as a tap does. While the Feed tray is open, the nest is laid out in the space above the tray
(`home.lift`, set by `trayFit` in `src/home.js`), smaller where it must be, so that every little, on the nest and on
the perches, stays in sight to take a treat. The nest moves with the tray as it opens and closes, and returns to its
place when the tray closes.

**Toys and littles.** When the bouncy ball is tapped, the party chases it for 3 seconds and bumps it on when
they reach it, up to 8 bumps, each keeping the chase going a little longer. While the music box plays, every
little sways and hops to it. Neither changes play.

**Little wishes.** Each local day one little, chosen from the day and the creature's seed, has a wish, shown as
a small bubble beside it; tapping the bubble says what it wants. It is either a trip to its home world type
(the one whose berry matches its kind), granted by finishing a quest there with that little in the party, or
(two times in five, when the pantry holds one) its favourite berry as a treat. A portal to a wished-for world
stays on offer, in a place not held by the journey's region or the Glimmerkin's own wish. Granting it gives
the little 4 experience. The wish is saved as `lwish` (`day`, `id`, `k`, `a`, `done`), and the journal
counts little wishes granted (`j.lwishes`).

**Friends.** Every pair of littles who finish a quest together counts it (`friends`, keyed by the two ids).
At five they become friends: the quest results say so, and a small heart floats between friends who sit
together. When resting littles must share perches, friends share one. Littles in the burrow count as well as
those in the nest; a little away on an adventure does not.

**Seeing friends.** A little's sheet (from Littles) has a Friends section: each friend as a portrait with a
heart on it, a burrow friend marked "In the burrow", and a friend in the nest opens its own sheet when tapped.
With none it says "No friends yet." Under it, "Getting to know" lists the littles it has finished at least one
quest with but is not yet friends with, closest first, each with five hearts, one filled for every quest
together, and "Friends after one more quest together." (or "N more quests"). In Where to?, a party of two or
three has a "Friends in this party · N pairs" row under the party, which shows the closest pair still to become friends
while folded and, opened, the pairs who are friends, then each other pair with its hearts and how many quests it
still needs. A party little with a friend in the party has a heart on its
portrait. Nothing new is saved for this: it all comes from `friends`. What's new (25) tells of it.

**The Friends page.** The journal's contents page has a Friends shortcut beside Take a picture. Its page lists every pair of
friends among the littles in the nest and the burrow, most quests together first, as two portraits with a full
heart between them, "N quests together", and, when the burrow holds one of them, that it lives there. Then
"On the way" lists every other pair that has finished a quest together, closest first, with an empty heart, five
hearts and how many quests it still needs. A pair's card also says what became of its friends' egg: "Their egg
hatched Fennel.", "…, who is off on an adventure.", or that it is waiting in the nest or the burrow. For that a
friends' egg keeps `pair` (the pair's key in `friends`), and the little that hatches from it keeps `pair` too,
as does its entry in `away`. Eggs laid before this have no `pair`, and their pairs show only the quest count;
so do pairs whose nest was full and who brought stardust instead. Back to the journal goes back. What's new (26)
tells of it.

**Friends' eggs.** The moment two littles become friends they leave an egg in the cradle, once per pair. It
carries their main kinds (`kinds` on the egg, with `from`, their names) and hatches a little of those kinds: a twin
when the kinds differ, otherwise one of that kind. The egg has a small heart on it, the results say what it will
hatch, and the hatching sheet names the two friends. When the nest already holds 8 littles and eggs, they bring
25 stardust instead. The journal counts friends' eggs (`j.feggs`). Pairs who were friends before this existed
leave no egg.

**Grown up.** At level 6 a little is all grown up: drawn 12% bigger, with fluffy tufts at its sides and a gold
star on its brow. The level-up line says so, and Littles and the little's sheet show "grown up". It changes
nothing else: the extra spark at level 6 was already there.

**Adventures.** A little that is all grown up can set off on an adventure of its own, by the player's choice only.
Its sheet in Littles has "Go on an adventure" (not for the last little at the nest), which asks first: "Stay a while
longer" or "Let it go". When the nest is full (and the burrow, once dug: `eggRoom` is 0), one grown-up little at the
nest, chosen by the local day and the creature's seed, asks with a speech bubble on the nest, "I'm going on an
adventure!"; tapping the bubble opens the same question. "Stay a while longer" stops the asking for the rest of the
day (`awayNo`). Letting it go shows "I'm going on an adventure!" and a picture of it setting off down a winding path
at sunrise with its pack, waving, and gives a parting gift picked from its seed: 2 moon keys, 2 bridge seeds or 2
spark lanterns. A charm it wore goes back to the charms. It leaves the nest and the party for good and is kept in
`away` (`id`, `name`, `kind`, `kind2`, `seed`, `left`, `gift`, `n`, `pics`, and `pair` for a little from a friends' egg); the journal counts littles who left
(`j.away`). Every 10 days after it left (`PIC_GAP`) it sends a picture, up to 10 (`AWAY_PICS`): a selfie, drawn from a
seed, of the little up close with one arm out to the camera, tilted a little, in one of eight places (a mountain peak
with a flag, a beach with a lighthouse, a waterfall with a rainbow, a mushroom wood, desert dunes, a balloon above the
clouds, a cloud castle, an icefield) at dawn, by day, at dusk or at night, named from the world adjectives ("the
Whispering Heights"), and in a little under half of them a garden visitor wants to be in it too. A picture is kept as
its seed and time (`s`, `at`, and `nu` until seen). At the nest, with nothing else open, unseen pictures are told
of once. A single one is shown on its own ("A picture from Pip"). Two or more come as one notice, "Post from your
littles", with a post bag and how many came from whom ("5 pictures have come from Pip and Mo, away on their
adventures."), and "Later" or "See them all". Either button counts them all as seen, so the notice does not come
back. "See them all" opens the post: those pictures, each little's together under its name, each opening large with
"Back to the post". They are kept in the journal and the list below either way. The journal has "Away on adventures" with each little, when it set off, its gift and its
pictures, each opening large. The tenth says it has found somewhere lovely to stay. What's new (23) tells everyone.
Littles has an "Away on adventures" card at its foot while anyone is away, naming them, which opens the same list on a
sheet of its own with Back to Littles. Each little in the list (there and in the journal) says when it set off, how
many pictures it has sent, when the next comes ("Next picture in 3 days", "tomorrow", "any moment") or, after the
tenth, that it has found somewhere lovely to stay, and its gift.
A selfie, as it arrives and opened from the journal or the list, has the same button as a picture (4.3.1, Keeping a picture on
the phone) to save it to the phone, 1200 by 1200.

A little carries 3 sparks, plus 1 at level 3 and 1 at level 6. A twin little, hatched from a twin egg, has
two kinds and both skills. A little can wear one charm: the ember ring (fights cost 1 less, and the wearer will go
near a gloom that scares its kind), the feather (the wearer can fly to fetch) or the lucky clover (chests give double
stardust and berries come in twos). Once the Glimmerkin has every starfruit mark, a starfruit can go to a little
instead and gives it a mark of its own (4.4.10).

**Your littles.** The Littles button opens Your littles: a grid of tiles, two across, one for each little at home, with
its portrait, name, kind (or its rare form, or "Twin" and its two kinds) and level, what it does in a few words ("Dispels
shadow veils"), its sparks as pips, and a Party badge on those in the party, whose tiles are edged in mint. A tap opens
the little's own sheet, which has everything else: its full skill and perk, its personality, its path, its friends and
its charm. Under the grid come the nest's song, the eggs, littles away, and Done and Play copy me, pinned at the bottom.
Rearranged 3 December 2026 (it had been a list of cards with four or five lines of small print each).

### 4.3.1 Nest play

More ways to be with the Glimmerkin and the littles in the nest. None of it changes quests, sparks or the balance
of the game, and all of it is there from the start. Each part has an entry in What's new (news version 6).

**Its favourite spot.** A stroke on the Glimmerkin lands on one of four spots, measured from where it stands:
the top of its head, the cheek on the left, the cheek on the right, or its tummy. Each answers in its own way: a
stroke on the head closes its eyes, a cheek leans into the finger, and the tummy makes it wiggle. One spot a day is
its favourite, rolled from the local day and its seed. Strokes there purr more, throw sparkles, and count twice
towards the long cuddle wish. The first time each day it is found, a toast names it. The save keeps `spot` (`day`
and `found`), and the journal counts the days it was found (`j.spots`) and which spot it was (`j.spotKinds`).

**Catch.** A berry or frostberry flicked upwards from Feed (released while moving up fast) flies in an arc
towards the Glimmerkin: the flick sets how high it goes and how far it leans to one side. The Glimmerkin watches
it and, when it comes down within reach, leaps and catches it. A caught berry feeds it exactly as a tap does, so
it is not thrown at all when it is full or asleep. Catches in a row are counted on screen, and the best run is
kept in the journal (`j.catchBest`); the tenth in a row gets a toast. A berry it misses that lands on the isle is
fetched by the nearest little on the nest and, if treats have opened and it has treats left today, eaten as a
treat; otherwise it goes back to the pantry, as does one that falls past the isle. Nothing is lost.

**Tricks.** A shape drawn with a finger on open sky (not on anything that can be tapped) asks the Glimmerkin
for a trick, and the line shows as it is drawn: a circle for spin, a zigzag (three turns or more) for wiggle, a
swipe up for leap and a swipe down for bow, and (from news version 36) a heart for blow a kiss, a star for strike a
pose, a spiral (round more than one and a half times) for chase its tail and a swipe across, either way, for roll over.
A heart and a star are told from a circle by their sharp corners (a turn of about 85 degrees or more within 20 px): a
star has four or more, and a heart has one at its bottom point. A swipe across that starts at the very edge of the
screen is taken by Android's back gesture and never reaches the game, so it is drawn on open sky. Anything else is
ignored. It tries the trick clumsily (half a turn, a
small hop) and a toast says to stroke it as praise. One stroke within about five seconds counts as praise, once
per try. Five praised tries and it knows the trick (`pet.tricks`, praised tries by trick, 5 when learned): from
then on it does it neatly, every little on the nest joins in with its own kind's trick, and when Joy is 60 or more
it shows off a learned trick by itself every 40 to 80 seconds. The journal lists the tricks it knows.

**Home with bits of the world on them.** Every little in the party comes home from a quest, finished or left
early, carrying seven bits of its world type: soot from Emberfall, seaweed from Tidehollow, leaves from Mossroot,
fluff from Cloudspire, glitter from Gloamglass, grit from Stonesong. The results say so. Each stroke on a little
(34 px of finger travel, as for hearts) rubs one bit off; when the last goes it gives a happy shake. Nothing else
depends on it. The little keeps `muck` (`b` the world type, `n` the bits left) until it is clean.

**Keepsakes.** After a finished quest, when no keepsake is waiting and fewer than eight are kept (18 once the store is open, 4.3.7), there is a 35%
chance that one little of the party brings home something it found there (preferring one of that world type's
three not yet kept). The results say so. That little stands in front of the Glimmerkin holding it up until a tap
on the little gives it over: the Glimmerkin is delighted and the keepsake sits on the back rim of the nest, eight
places in all. Tapping one there tells its story, as in "Sea glass from Tidehollow, found by Pim on 12 November".
Each world type has three: Mossroot an oak leaf, a mossy pebble and a seed pod; Emberfall an ember stone, an ash
feather and a fire opal; Tidehollow a sea shell, sea glass and a pearl; Cloudspire a cloud feather, sky glass and a
wind-smoothed pebble; Gloamglass a glow crystal, a moth wing and a lamp bead; Stonesong a singing pebble, a fossil
shell and a quartz chip. The save keeps `keeps` (each with `b` the world type, `i` which of its three, `by` the
little's name and `at` the local day) and `offer` (the one waiting: the little's `id`, `b` and `i`). The journal
lists them.

**Little tower.** A little carried and put down with its feet on another little's head climbs on top of it,
up to three high, onto the top one only. Put down anywhere else, carrying works as before, so the party and the
perches do not change. Two high stand steady for 9 seconds. Three high wobble more and more and topple after 4.5
seconds, or 7 when each is friends with the one below. A Pebblit at the bottom never wobbles and stands for 12
seconds. A tap on any of them brings the tower down at once, as does the Glimmerkin falling asleep: they tumble
apart in a giggling heap and go back to their places. Only one tower stands at a time. The journal keeps the
tallest (`j.tower`).

**Bedtime pile.** While the Glimmerkin sleeps, every little leaves the nest or its perch and curls up against
it, spread round the front of it from left to right with its face left clear, a second row when there are more
than six. They are ordered so that friends lie side by side. On waking they go back to their places. A tap on a
sleeping little makes it shuffle a little closer without waking anyone. A dream bubble beside the sleeping
Glimmerkin shows the last world type it visited (`dream`, set as any quest ends), drawn from that world's own tiles
with a portal glowing in it.
Once it has the 25 Rest a quest needs (4.2, Ready to travel), the bubble turns gold and shows the world type of the
first portal on offer instead. As Rest reaches 25 while the nest is on screen (not on coming back after time away),
a message says so once: "[name] has rested enough to travel, and dreams of [portal]. Open Where to? when you are
ready." Where to? names that portal too. What's new (news version 35) tells of it.

**Nest life.** When nobody has touched the nest for 12 seconds, no sheet is open, the Glimmerkin is awake and
nothing else is going on (a toy, a tower, a catch, a trick), the littles do something of their own every 10 to 18
seconds, picking friends together where they can: two on the nest chase each other round it for 5 seconds; one
dozes off for 6; one hops over to another and tidies it, with hearts; or one does its kind's trick at the
Glimmerkin, which is pleased. Nothing is saved.

**Copy me.** Littles has a Play copy me button, which works when two or three littles are on the nest. The
Glimmerkin points at them one after another with a sparkling line, and each does its kind's trick with a note of
its own. Then it is the player's turn: tapping the littles in the same order. The first round shows two, and each
round copied right adds one more to the same sequence. A wrong tap ends the game, raises Joy as a toy does, and
says how many rounds were copied; the best is kept (`j.copyBest`). Picking a little up or the Glimmerkin falling
asleep ends a game without a score.

**Pictures.** The journal has a Take a picture button. It closes the journal, and everyone poses for a moment
(the Glimmerkin hops, every little does its trick; a sleeping nest stays asleep) before a white flash takes the
picture. The album keeps how to draw it, not an image: the time of day, the season, whether it was asleep, the
Glimmerkin's look (name, seed, bond, diet, marks and form) and each little's kind, seed, name and whether it was
grown up, party first. That is a few hundred bytes a picture. It holds twelve; a thirteenth pushes out the
oldest. Once the flash fades the new picture shows on a "Picture taken" sheet saying it is in the journal (and when
the oldest made room for it); if the player has already moved on, a toast says so instead. The journal shows them
newest first, and tapping one shows it larger with its date and who was in it, with a button to remove it. The save keeps `pics`.

**Keeping a picture on the phone.** The "Picture taken" sheet and each journal picture have a button that saves the
picture as a PNG (`src/keep.js`): drawn again at four times its size on the sheet (1200 by 840), named
`glimmerkin-<name>-<date>.png`. A web page cannot write to the camera roll, so on an iPhone or iPad the button reads
"Save to Photos" and opens the share sheet with the file, where Save Image puts it in Photos; the PNG is drawn and
encoded inside the tap, because Safari opens the share sheet only from a tap. Everywhere else it reads "Save picture"
and downloads the file: Android keeps it in Downloads, which the photos app shows, and the toast says so. It all
happens on the device, so it works offline, in the home screen app and from a `file://` page. In the Google Play app
(section 5) the PNG goes through the app into the phone's photos, in a Glimmerkin album (Pictures/Glimmerkin), and
the toast says so. Selfies from littles
away on adventures (4.3) have the same button. What's new (24) tells of it. The button sits in the journal rather than
the top bar, where a fourth button would crowd out the creature's name on narrow phones.

**Welcome home.** When a quest ends and its results are closed, the littles who stayed behind rush over to
the party for three and a half seconds, hopping: each to a friend in the party if it has one, where the two hug
with hearts, otherwise to the nearest of the party, staying on the isle. Then everyone goes back to their places.
Nothing is saved.

### 4.3.2 Fingertip play

More ways to play with the Glimmerkin by touch, all in the nest and all there from the start (`src/touch.js`). Like
nest play (4.3.1), none of it changes quests, sparks or the balance of the game. What's new (news version 36) tells of
it, and How it works has a line on it.

| Gesture | Where | What it does |
| --- | --- | --- |
| Hug: press and hold still for 0.6 seconds | On the Glimmerkin, awake | It closes its eyes and leans towards the finger, and a warm glow grows under it. Every 0.7 seconds held counts as a stroke (Joy, the favourite spot, praise for a trick, the long cuddle wish). At 3 seconds a ring of hearts blooms: a big hug, counted once per hold |
| Stretch: hold, then pull | On the Glimmerkin, once a hug has begun | It stretches after the finger like dough, up to half as tall again, or squashes when pulled down, and leans with a pull to the side. Pulling is not stroking. Let go, and it boings back with a wobble ("Boing!") |
| Boop: two taps within 0.45 seconds | On its face | The first tap is an ordinary tap. On the second it scrunches up and sneezes sparkles in its own colour ("Achoo!"). The third boop within 4 seconds of the one before makes it boop you back: it leans out of the screen with hearts |
| Tickle: four short turns of the finger within 0.8 seconds | On its tummy | Each sweep shorter than 0.45 of its size, so a stroke is never a tickle. It rolls onto its side giggling, with "hee hee!" floating up, for as long as the tickling goes on; when it stops, it peeks up and asks "More?" |
| Follow the light: hold still for 0.5 seconds, then move | Open sky, awake, nothing in flight | A glow follows the finger. The Glimmerkin hops along the nest after it, up to 0.42 of the isle's width either side, watching it, and leaps for it when it is held high over its head. Touching its nose with the light gives a heart. Let go and it hops back to the middle. A held light is never read as a trick shape |
| Echo my beat: three to ten taps, then a pause of 0.9 seconds | Open sky, awake, not during copy me | It chirps the same rhythm back on the chime notes, hopping on every beat, and every little bobs along. Taps still close the berry tray as before |
| Shake the phone: three jolts of 16 m/s² or more within 0.8 seconds | Anywhere in the nest with no sheet open, awake | The nest becomes a snow globe for about 3 seconds: the season swirls round it and settles (snow in winter, blossom in spring, fireflies in summer, leaves in autumn), the littles tumble, and the Glimmerkin sways with stars circling its head. A gentle sway does nothing, and a sleeping Glimmerkin sleeps through it |
| Two fingers: spread or pinch | Anywhere in the nest, awake | It follows the fingers: spread, it puffs up to a third bigger and glows; pinched, it curls into a ball with its eyes shut. Let go when spread by 1.22 or more and it lets the air out ("Pfft!"); pinched to 0.8 or less, it pops out again with a hop ("Ta-da!"). A second finger cancels whatever the first was doing |

**Motion on an iPhone.** iOS gives a page the phone's motion only after asking, and only from a tap. When the
browser needs that, How it works has a "Shake to play" card that asks. Once allowed, the save keeps `motion: true`
and the game asks again quietly on the first touch of each visit, since iOS forgets. Android and other browsers need
no question. Nothing about the motion is stored.

**Two fingers.** The canvas follows a second finger only in the nest (`src/boot.js`). Everywhere else one finger
works as before.

**The save.** `motion` (false by default, and for older saves) and `j.touch`, counts by gesture (`hug`, `boop`,
`tickle`, `stretch`, `light`, `beat`, `shake`, `puff`, `curl`), each first one with a toast. The journal shows them in
one line under In the nest, "Fingertip play: 2 big hugs, 1 boop."

### 4.3.3 Little games

Once a day one little asks to play a short game of its own (`src/lgames.js`, with each game in a file of its own).
Little games open with the fifth finished quest (4.4.3). What's new (news version 40, 41 for Pebble Pile, 42 for Bubble Pop, 43 for Lantern Link, 44 for playing at any time, from 79 to 86 one for each of the second round of games, and 90 for making them easier to finish) and How it works tell of them.

**Two games for every kind.** Added 5 December 2026. Every kind of little has two games of its own: the first four
(Berry Swap, Pebble Pile, Bubble Pop, Lantern Link) and a second round of eight, each a familiar kind of game made with
the game's own pieces. Each arrives in a pull request of its own and is listed in the table below as it lands.

**The ask.** Each local day one little is chosen from the day and the creature's seed, never the little with today's
little wish when there are two or more, and saved as `gask` (`day`, `id`, `g` the game, `done`). It asks for one of its
own kind's games, the one played fewer times (either, chosen from the day, when they are even); a little whose kind
has no game yet asks for the game played least. While the Glimmerkin is awake, a
bubble beside the little shows the game, on the side away from the Glimmerkin. Tapping it opens "[name] wants to play"
with the game, what playing gives, "Not now" and "Play with [name]". Not now leaves the bubble where it is. The ask
lasts until it is played or the day ends; a little who leaves on an adventure takes it with it.

**Playing.** A game plays in the bonus world's frame (4.4.6): its name at the top, "A game with [name]", a count, and its
rule's one word, which opens the rule when tapped. The bar holds "Back to the nest", which ends the game with the score
so far; the back button does the same. Leaving before the first move that counts ends nothing: the ask stays. Nobody
can lose a little game: nothing the player has is ever taken away. The first four play to a goal or a clock. The
second round can also end early, when the sparks, splashes or misses a game gives run out, and they quicken the longer
they are played; each such game's rule sheet says how it ends, and what it pays is by its score as for any other. One in
progress is not kept if the page is closed.

**What it gives.** A game a little asked for pays 5 to 15 stardust (5, and 1 more for every tenth of the way to its
goal), which raises the bond as all stardust does, gives that little 3 experience and the Glimmerkin 8 Joy, and uses up
the ask. Reaching the goal also brings one berry of the little's kind to the pantry. The results sheet gives the score
and the best so far. The journal counts each game's plays and keeps its best (`j.games`, by game: `n` and `best`).

**At any time.** Every little game can also be played whenever the player likes, just for fun: it pays nothing, uses up
no ask, and counts towards the plays and the best. There are three ways in. From the day little games open, the journal
has a Little games button: a page of every game, each played with a little of its kind (or the first little), with its
best and its plays, or "Not played yet". A little's sheet, under Littles, has a "Little game" card for a little whose
kind has a game: it plays that game with that little, unless the little is the one asking today, when it opens the ask
instead. And the results sheet of any game has "Play again for fun", which starts the same game again, unpaid.
A little whose kind has two games has a card for each. Little games do not count towards friends.

**Every game is built by code and checked to be fair.** Its rules sit in `src/core.js`, and `test/littlegames.test.js`
plays 1,500 of each.

| Little game | Kind | How it plays | How the rules keep it fair | Goal |
| --- | --- | --- | --- | --- |
| Berry Swap | Bloom | A 7 by 7 bed of the six berries. Swapping two side by side (dragging one onto its neighbour, or tapping one and then the other) so that three or more of one berry line up across or up and down clears them; the berries above drop and new ones fall in, and any lines that makes clear too. A swap that lines nothing up swaps back and costs nothing. Four or more in a line leave a starfruit in their place; swapping a starfruit with anything beside it clears its whole row and column, and a starfruit caught in that sets off its own. Every berry of the little's own kind cleared goes in its basket. 20 swaps. After 9 seconds without a swap, one swap that works glimmers | A new bed never has a line already made and always has a swap. When a swap leaves none, the berries shuffle until there is one and no line is made. The test plays every bed with a player who picks a swap lining up its own berry where there is one: no bed is ever stuck or left with a line made, and the basket fills in 65 to 97 games in 100 (about 85) | 15 of the little's berries. The game ends when the basket is full or the swaps run out |
| Pebble Pile | Stone | Pebbles fall into a burrow 7 wide and 12 deep, three at a time, in a line or a bend, each pebble in an element's colour. Dragging sideways moves them, a tap turns them (nudging aside if they would bump something), and a swipe down drops them to the bottom; a dotted outline shows where they would land, and a panel shows the next three. A row filled from side to side sings and goes, and everything above drops. About one piece in seven has a glowing pebble, which makes its row count twice. When the next piece cannot come in, the little hops on the pile and stamps it down: the top five rows go, and play goes on. They fall a row every 0.85 seconds at first, quickening to 0.42. It starts on the first touch, or after 1.5 seconds, and lasts 90 seconds | Pieces come from a shuffled bag of two lines and four bends, so neither stays away long. A turn or a move only ever leaves a piece inside the burrow. The test plays every game twice for 36 pieces (about what 90 seconds holds): placed with some thought, the goal is sung in nearly every game; dropped anywhere, the pile is stamped down and the next piece always has room | 10 rows sung. The game ends when the clock runs out |
| Bubble Pop | Tide | A pool 7 wide and 9 deep full of bubbles in four colours. Tapping a bubble that touches another of its colour, across or up and down, pops the whole group; a press shows the group first. Bubbles float, so the ones below rise into the gap, and an empty column lets the ones to its right move along. Six or more at once leave a pearl, counted at the top. A lone bubble says it has nobody of its colour beside it. After 10 seconds without a tap, a group that can be popped glimmers. The Puddlefin swims along under the pool. The game ends when no two touching bubbles match | A pool is kept only when popping the biggest group every time pops at least the goal, so the goal can always be reached (about one pool in five is thrown away). The test taps 1,500 pools at random: after every pop the bubbles sit packed to the top and the columns to the left, every game ends, and the goal is reached in most of them | 50 of the 63 bubbles popped; every one of them clears the pool |
| Lantern Link | Glow | A frame 6 wide and 7 deep of lanterns in five colours. A finger put on a lantern and dragged through others of its colour that touch it, across, up and down or at the corners, lays a glowing chain; a lantern counts only when the finger is near its middle, so a diagonal does not catch its neighbours. Dragging back onto the one before takes the last lantern off. Lifting lights a chain of three or more: they float off and new lanterns drop in from the top. A chain of two lights nothing and costs nothing. A chain of five or more lights every lantern beside it as well, of any colour. 12 chains. After 10 seconds without one, a chain of three glimmers | A new frame always holds a chain of three, and when lighting one leaves none, the lanterns swap places until there is one. The test plays 1,500 frames with a player who drags short, wandering chains of three to six: every chain is one colour and touching, a long chain lights its neighbours, a frame never runs out of chains, and the moon fills in most games | 50 lanterns lit fills the moon. The game ends when the chains run out |
| Ember Bounce | Ember | A brick breaker. A bramble wall 7 bricks across and 5 down stands at the top of a field 1 wide and 1.5 deep. The little holds a leaf up on its head; a finger anywhere moves the leaf, and a tap (or 1.6 seconds) sends the spark up from it. The spark burns a brick it touches and bounces back; where it lands on the leaf sets its angle. Gloom fog takes two touches, some brambles hold a berry, and one is a cage with a little in it, freed when burned. A wall burned away brings the next, mirrored like the first, 8% quicker, with a little more fog, and every bounce off the leaf quickens the spark by 1.2%, up to a limit. Three sparks; one that falls past the leaf is gone, and the game ends with the third | The spark never climbs or falls more gently than 38% of its speed, so it cannot skim sideways for ever, and after 8 seconds without burning anything the leaf sends it straight at the nearest brick. The test plays 1,500 games with a player who follows the spark with a small wobble: the goal is reached in 75 to 98 games in 100 (about 90), nothing burns wrongly, the spark never leaves the field, and no game goes 30 seconds without burning; a careless player loses all three sparks | 40 bricks burned (`BOUNCE.goal`). The game ends when the last spark is lost |
| Kite Tail | Gale | A snake game. A kite flies over a sky 9 wide and 12 deep, a cell at a time, the little riding it and a tail of ribbons behind. A swipe steers it up, down, left or right (never straight back; two turns can wait their step). The sky wraps round at its edges. Each ribbon caught makes the tail one longer and scores one; three of one colour caught one after another are a gust, worth two more. A storm cloud comes with every fifth ribbon (four at most). It steps every 0.4 seconds at first, 0.006 quicker for each ribbon, down to 0.22. Flying into the tail or a cloud brings the kite down and ends the game | A ribbon only ever lands on a free cell two or more from the kite, and a cloud only on a free cell four or more from it, off the ribbon and out of the line it is flying. The test flies 1,500 games with a player who takes the shortest clear way to each ribbon: nothing lands on the kite, its tail or a cloud, every game ends, and the goal is reached in most of them | A score of 20. The game ends when the kite comes down |
| Peekaboo | Glow | A pairs memory game. Littles hide in pairs under leaves, chosen to be easy to tell apart: one of the player's littles of each kind (a visitor where it has none), then visitors who are twins of two kinds. A tap turns a leaf, and a second tap another; two the same stay found, two that differ cost a miss and hide again after a moment. Round one is 4 by 3 leaves, round two 4 by 4, and every round after 5 by 4. In each round one face is cheeky (one of the player's Cheeky littles when there is one): the first time a leaf of it hides again after a miss, it swaps places with another hidden leaf, and the two are seen changing places. Another face is shy (a Shy little when there is one), and its leaves now and then show two eyes. Ten misses; clearing a round gives five back, one fewer each round after and never fewer than two, up to ten. Clearing the third round finishes the game; it ends early if the misses run out | Every face is dealt exactly twice, and a cheeky swap only ever moves hidden leaves. The test plays 1,500 games with a player who remembers what it has seen but forgets a leaf now and then (15 in 100 each turn): the goal is reached in most of them | 14 pairs found. The game ends when the third round is cleared, or when the misses run out |
| Seed to Starfruit | Bloom | A merge game. A bed 4 by 4. A swipe slides everything one way as far as it goes; two of one stage that meet grow into the next, each tile only once a swipe: seed, sprout, bud, flower, berry, starfruit. Growing stage k scores 2 to the power k (a sprout 4, a starfruit 64); two starfruits that meet burst into stardust for 128 and leave the bed empty. After a swipe that moved anything, a seed (one time in ten a sprout) comes up in an empty bed. Every 20th swipe a gloom weed takes an empty bed (two at most): nothing slides through it, and it wilts once two things have grown beside it. A swipe that would move nothing does nothing. The game ends when no swipe would move anything | A weed is only placed where a swipe is still left. The test plays 1,500 games with a player who picks the swipe that scores most and leaves most beds empty: every game ends, nothing is lost or made from nothing in a slide, and the goal is reached in most of them | A score of 600. The game ends when no swipe is left |
| Gloom Peek | Ember | A whack-a-mole game. Nine burrows in three rows. Sleepy glooms pop up one after another and duck back down if nobody taps them; about one pop in six is a little instead (one of the player's). A tap on a gloom calms it, and it floats away smiling. Booping a little takes two seconds off the clock. Pops come every 0.85 seconds or so at first and 0.45 by the end, each up for 1.6 seconds at first and 1 by the end, about 78 glooms in a game. It starts on the first touch or after 1.5 seconds and lasts a minute; five glooms slipping back down end it early | The plan of every pop is made from the seed: never two in one burrow at once (with a moment between), never more than three up together. The test plays 1,500 plans with a quick player (tapping 0.4 seconds after a gloom shows, then 0.3 seconds before the next tap) and an ordinary one (0.6 and 0.45): both reach the goal in nearly every game, and a very slow one (1 and 0.7) loses most games to five slips | 45 glooms calmed. The game ends when the minute is up, or at the fifth slip |
| Pebble Putt | Stone | Mini golf over six holes. Each hole is a course 8 tiles wide and 12 deep: lawn two or three tiles wide running straight, round a bend or in a dogleg from the tee to a burrow with a flag, hedges all round, sometimes a pond tile beside the way, and up to two of the player's littles standing on the lawn as bumpers. Pulling back anywhere and letting go rolls the pebble the other way, harder the further the pull (up to 3.5 tiles' worth); a dotted line shows the way. The pebble slows on the grass, bounces off hedges and littles, and drops into the burrow when it rolls over it slowly enough. A pond puts it back where the shot began, a stroke more. A hole scores par + 3 less the strokes (a hole in one 5, never below 0). A hole not sunk by par + 3 strokes is picked up and scores 0; two picked up end the round early | A course is kept only when a searching player (36 directions, six strengths, the best six places each stroke) sinks it in four shots or fewer, and its par is that number plus one. The test plays 600 rounds with a player who picks the searched best shot and then misses it by up to 3 degrees and 7% of the strength: every hole can be sunk, and the goal is reached in most rounds | 15 points. The round ends after the sixth hole, or the second picked up |
| Brook Hop | Tide | A crossing game on water. A brook 9 cells wide and 8 deep: the near bank at the bottom, three lanes of water, a grassy bank halfway, two more lanes, and the far bank with four burrows. Lanes take turns drifting left and right; three carry logs 3 or 4 cells long and two carry clumps of 2 or 3 lily pads, some with a frog. They drift 0.3 to 0.5 cells a second. A swipe hops one cell up, down, left or right, and a tap hops forward. A hop that lands within 0.4 of a cell of a log or pad steps onto it. A little on a log or pad drifts with it; the banks at the sides hold it back, but it goes in if what it stands on slides away. Open water is a splash. A hop up from the last lane lands in the nearest empty burrow within a cell, or is refused. Each little home scores one. Four home start the second crossing: its lanes 25% faster, some clumps dip under now and then (they ripple first; a clump with a frog never dips, and a dip is a splash), and a gloom rides one log (landing on its end of the log is a splash). Four home again finish the game; three splashes end it early | Every lane has its logs or pads no more than two cells apart all the way round, and loops where nobody can see it; nothing dips on the first crossing. The test checks 600 brooks that way, and plays 150 games each with a player who looks a few hops ahead, re-thinking every 0.3 seconds, and an ordinary one who looks one hop ahead every 0.6 seconds: both finish the game in nearly all of them | 8 littles home. The game ends when both crossings are done, or after the third splash |
| What the Wind Moved | Gale | A spot-the-difference game. Two pictures of the nest, one above the other, labelled Before and After the gust: the player's Glimmerkin, the little playing and up to two more littles standing on the nest, and eleven things about them (berries, flowers, toadstools, eggs, pebbles and leaves on the ground; stars, leaves and hanging lanterns above), all drawn still. The after picture has five changes: a thing gone, a thing blown in, a thing a new colour, a thing grown half as big again, or a creature dozing off. A tap on either picture within a tenth of the picture's width of a change rings it on both; a wrong tap takes three seconds off the clock; a tap on a change already found does nothing. All five found bring the next gust, a new picture, and 20 seconds more; there are three gusts, and spotting all of the third finishes the game. One change spotted scores one | Things are placed so none overlaps another. A picture's five changes are of at least three kinds, inside the picture and at least 0.17 of its width apart, so one tap never finds two. The test checks 3,000 pictures: five real changes each, nothing overlapping before or after, and a tap anywhere within reach of a change finding it and only it | 10 changes. The game ends when the third gust is spotted, or when the time is up: a minute, plus 20 seconds for each picture finished, less the wrong taps |

### 4.3.4 The cooking pot

Added 29 November 2026, in `src/pot.js`. It opens after the fifteenth finished quest (an unlock sheet, "The cooking pot"),
and from then the Feed tray has a "Cooking pot" button. The pot takes three berries from the pantry, picked like the
potion pot's (a berry tapped in the pot comes back out; "Empty it" clears it), and "Cook it" spends them. Three
berries that make a recipe make its treat; any other three make mush. Six recipes, one from each world type
(`RECIPES`):

| Treat | Berries | What it does when eaten |
| --- | --- | --- |
| Glowdrop jelly | Tideplum, Glowdrop, Glowdrop | Joy fills to the top |
| Ember toffee | Emberberry, Emberberry, Cloudpuff | Belly fills to the top |
| Tideplum tart | Tideplum, Tideplum, Mossfig | Rest goes up by 40 |
| Mossfig crumble | Mossfig, Mossfig, Pebblenut | On the next quest every little carries one more spark |
| Pebble pie | Pebblenut, Pebblenut, Emberberry | The next quest brings 15 more stardust home |
| Cloudpuff cake | Cloudpuff, Cloudpuff, Glowdrop | Belly and Joy each go up by 30 |

Glowdrop jelly is known from the start. Each other recipe is found after a finished quest in its own world type, two
times in five (`RECIPE_FIND`), said on the quest's last sheet, or by cooking its three berries without knowing it ("A
new recipe!"). The sheet runs: treats to eat, In the pot with the berries to pick, then "Recipes · N of 6" with a card for each
recipe known and one line for the rest, "Still to find: N", with a chip naming the world type of each; Empty it and Cook
it stay pinned at the bottom (rearranged 3 December 2026; unknown recipes had each had an empty card). Treats are kept until eaten, each with
an "Eat" button: the Glimmerkin eats it. Mush raises Joy by 5. The crumble's spark and the pie's stardust wait for the
next quest (`next`), and that quest's start and last sheet say so.

Saved as `pot` (null until first opened): `known`, `treats` (by id, and `mush`), `next` (`spark`, `dust`), `sel` (the
berries in the pot), `cooked` and `mush`. What's new (news version 58) tells of it, and How it works has a line on it.
`test/pot.py` checks the unlock, cooking, mush, learning by cooking, eating each kind of treat, the next quest, a recipe
found after a quest and an older save.

The mockup's half recipes (part found in one world type, the rest in another) are whole recipes found in one world
type instead, and treats are eaten by the Glimmerkin rather than given to a little.

### 4.3.5 Weather at the nest

Added 29 November 2026, in `src/nestsky.js`. Over the season's falling flakes, petals, seeds and leaves (4.4.5), the
nest has weather of its own, two hours at a time (`NEST_SKY_HOURS`), rolled from the local day and the hour alone, so
the same for every player that day. Each season has its odds (`NEST_SKY_ODDS`), and what is left over is clear:

| Season | Weather |
| --- | --- |
| Winter | Snow 40%, wind 20% |
| Spring | Rain 35%, wind 15% |
| Summer | Rain 15%, wind 15% |
| Autumn | Rain 30%, wind 30% |

A clear spell in the daytime (7 to 19) straight after rain is a rainbow instead. The littles answer it:

- **Rain.** Rain streaks over a slightly darker nest, puddles ripple on the isle, each little holds a leaf over its
  head, and now and then one splashes, by the clock.
- **Snow.** Heavier snow falls, and a little on the isle builds a snow-little beside it, wearing a scarf of the little's
  colour, with the label "A snow-little" for a few seconds.
- **Wind.** Gusts streak across the sky with leaves tumbling past, and the littles hold on with a hop now and then.
- **Rainbow.** A rainbow arcs behind the isle, fainter at night.

The weather draws on no chance of its own (no `Math.random`), so the nest's other chances go on as before. It
changes nothing in care, quests or the balance of the game, and nothing is saved. What's new (news version 63) tells of
it, and How it works has a line on it. `test/nestsky.py` checks the odds by season, each weather and the littles'
answers, and that care is unchanged.

### 4.3.6 Put things where you like

Added 29 November 2026, in `src/place.js`. Press and hold (`HOLD_TIME`, as for carrying a little) a keepsake, a lantern
or a wind chime in the nest, and it follows the finger along the place it belongs, with a dashed ring round it:

- a **keepsake** along the back rim of the nest, kept to the back half so it is never hidden by the front of the nest;
- a **lantern** anywhere round the edge of the isle, drawn behind or in front of the nest by where it stands;
- a **wind chime** along the front rim, no further out than 0.9 of the isle's half-width either side.

Let go and it stays there ("The lantern stays there now"). A quick tap does what it always did: a keepsake tells its
story and a chime rings. Things never moved keep the places they always had. Saved on each keepsake as `a` (its angle
on the rim, in half turns, from 1.06 to 1.94), and in `place`: `lant` (degrees round the isle) and `chime` (across the
front rim), each by world type. Nothing here changes care, quests or the balance of the game. What's new (news
version 64) tells of it, and How it works has a line on it. `test/place.py` drags each with a real pointer and checks
the limits, a quick tap, the save across a reload and an older save.

### 4.3.7 Rooms of the nest

Added 2 December 2026, in `src/rooms.js`. It opens after the sixteenth finished quest (an unlock sheet, "Rooms of the
nest"). The nest then has a room to each side: the store to the left and the sleeping nook to the right. At the top of
the nest, under the HUD, three dots show which of the three is on screen, with the rooms' names either side, "The
store" to the left and "The sleeping nook" to the right, each with an arrow. A tap on a name, or a swipe that starts on
it and goes towards the middle of the screen, slides the nest aside and the room in. In a room, a swipe sideways
towards the nest (50 px, more across than up or down), the name "The nest" at the top, or the back button (section 5)
goes back. Anywhere else in the nest a swipe across is still the roll over trick (4.3.1), so the two never meet. Feed
and Sleep from a room go back to the nest first. Two fingers (4.3.2) only work in the nest itself. Every quest, garden
or village visit comes back to the nest.

- **The store.** Wooden shelves. The top shelf holds the keepsakes the nest's rim has no room for: once the store has
  been visited, littles bring home up to 18 keepsakes (`ROOM_KEEPS`, every one there is) rather than 8. The rim keeps
  showing the first eight, and a ninth on goes to the shelf ("It goes on a shelf in the store"). The middle shelf is the
  pantry: a jar for each of the six berries, starfruit and frostberries, each showing how many there are. The bottom
  shelf has the cooking pot's treats (4.3.4), once the pot is open. A tap on a keepsake tells its story, as on the rim;
  a tap on a jar or a treat says what it is and how many, and where to use it.
- **The sleeping nook.** A round window with the sky outside, fairy lights, and four hammocks (`NOOK_BEDS`). A little
  in the nook naps in a hammock, with z's floating up. A tap on a hammock rocks it.

**Littles wander.** Once either room has been visited (`rooms` is set), each resting little (not in the party) goes
where the clock says, rolled from its seed every five minutes (`ROOM_SLOT`): about one time in four to the nook, one
in five to the store (three at most there, four in the nook), otherwise the nest, which keeps two resting littles at
most while the rooms have room (4.3.12). One on its way hops off the side of
the nest towards its room, and comes back the same way. A little stays in the nest whatever the clock says while the
nest is waiting on it (holding up a keepsake, today's little wish, today's game ask, asking to go on an adventure) or
it is busy there (carried, in a tower, in nest life, being welcomed home), and everyone comes home to the bedtime pile
while the Glimmerkin sleeps. A little away cannot be tapped in the nest and is not picked for nest life.

Nothing here changes care, quests, sparks or the balance of the game, beyond the store's shelf for more keepsakes.
Saved as `rooms`: null until a room is first visited, then `at` (the local day) and `seen` (`store`, `nook`, each
true once its first-visit toast has been shown). Which room a little is in is not saved. What's new (news version 68)
tells of it, and How it works has a line on it. `test/rooms.py` checks the unlock, the names, taps and swipes both
ways, the back button, a swipe across open sky still being a trick, the store's jars, keepsakes and treats, wandering
littles and the party staying, rocking a hammock, Feed from a room, bedtime, a keepsake past the rim, a reload and an
older save.

The mockup's arrows sat lower in the sky; they sit in one row with the dots at the top instead, clear of the trader's
balloon and the gift. The mockup said to swipe sideways from the nest: a swipe across open sky was already the roll
over trick, so in the nest the swipe starts on a room's name, and only in a room does a swipe anywhere go back.

### 4.3.8 Personalities

Every little is someone (`src/persona.js`). Each has one of eight personalities and a favourite world type, both rolled
from its seed with numbers of their own, so nothing new is saved for them and every little ever hatched has one at
once. None of it changes quests or balance.

| Personality | What it is like |
| --- | --- |
| Bold | Charges in first and asks questions afterwards |
| Shy | Hides behind its friends, and is braver than it looks |
| Peckish | Thinks about berries most of the time |
| Dreamy | Stares at clouds and forgets what it was doing |
| Bossy | Has opinions about how everyone should do things |
| Cheeky | Pokes, giggles and gets away with it |
| Tidy | Cannot bear a crumb out of place |
| Soft | Hugs first, always |

- **Tapping a little** once names it, its personality and its kind, and it says one of four lines of its
  personality's own ("Pip, a bold Cinderkit: "Point me at the nearest gloom." Tap twice for a trick."). What it does
  is on its sheet.
- **Its sheet** has a Personality section: the personality, what it is like, its favourite world, and which
  personalities it squabbles with. The hatching sheet says what the new little is like.
- **Coming home** from a quest that was finished, one little of the party says something on the results, in its
  personality's words. A little back from its favourite world says so instead.
- **Squabbles.** Some personalities clash: bossy and cheeky, tidy and peckish, bold and dreamy, bossy and bossy,
  tidy and cheeky, bossy and shy. On about every other local day (rolled from the day and the nest's seed), once the
  nest has been left be for 20 seconds with nothing else going on, two littles at the nest (not in a room) whose
  personalities clash fall out over something small, and a toast says so. A grey cloud with a little flash hangs
  over each until it is stroked. When both have been stroked they make up: hearts, 2 experience each, and one more
  quest together towards their friendship. At most one squabble a day. The save keeps `squab` (`day`, `a`, `b`, `ok`
  the ones stroked, `what`, `made`) and the journal counts `j.madeUp`.

What's new (69) tells of it. `test/persona.py` checks the personalities, the tap line, the sheet, the line on coming
home, a squabble and making up, and a reload during a squabble.

### 4.3.9 Hidden littles and the Littles book

Each kind of little has three rare forms, and any little may hatch shimmering (`src/rare.js`). A rare form is a look and
a name only ("Frost Cinderkit"); it changes nothing in quests. Which form an egg hatches is decided as it hatches, by
what is true at the nest then:

| Kind | Under its own Mythic | Other forms |
| --- | --- | --- |
| Ember | Golden (Sunflare) | Coal at night, Frost in snow |
| Tide | Crested (Tidecaller) | Moonlit at night, Rain in rain |
| Stone | Crystal (Cairnheart) | Mossy in rain, Snowcap in snow |
| Bloom | Crowned (Wildcrown) | Dewy in rain, Rainbow under a rainbow |
| Gale | Sky (Skydancer) | Gusty in wind, Moonmoth at night |
| Glow | Star (Starlantern) | Midnight at night, Prism under a rainbow |

The weather is the nest's (4.3.5) and night is 9 pm to 5 am. When more than one is true, the Mythic's form wins, then
rainbow, snow, rain, wind and night. With none true, about one egg in forty hatches shimmering, rolled from the new
little's own seed, so nothing draws on `Math.random`. A twin takes the form of its main kind. A rare form has its own
colour and something to wear: rays, embers, frost tips, a wave, a crescent moon, raindrops, crystals, moss, petals, a
rainbow, orbiting stars or wind swirls; a shimmering one has the starfruit shimmer. The little keeps `rare`, and
carries it on an adventure (`away`).

The hatching sheet says "A rare one!" and whether it is new in the book. The journal's **Littles book** follows the
Littles section: "The Littles book · n of 30", the plain and rare forms of each kind in turn. A form hatched shows its
picture and name; one not yet hatched shows a dark silhouette, "?" and its riddle ("Hatches where it is coldest, though
it is born of fire"). `j.book` keeps every form ever hatched, by `kind:form`; at load every little in the nest and the
burrow is written in, so an older save starts with its plain kinds.

What's new (70) tells of it. `test/rare.py` checks the rule for every kind and condition, the odds of shimmering,
hatching plain and rare littles, the sheet, the book with its silhouettes and riddles, an older save and an adventure.

### 4.3.10 The nest's song

Every kind of little hums a line of its own, all in one key over four bars of C, A minor, F and G at 0.3 seconds a
step, about ten seconds in all (`src/song.js`, made by the sound code like every other sound):

| Kind | Its line |
| --- | --- |
| Stone | A soft drum, three beats a bar |
| Ember | A bouncing bass on the chord's root and fifth |
| Tide | A rippling arpeggio, every step |
| Bloom | Two-note chords off the beat |
| Gale | One long high note a bar |
| Glow | Sparkles high up, more in the second and fourth bars |

The nest sings what the littles at home can make: each kind once, however many of it there are, from the littles in
the nest (not the burrow). A twin hums both its kinds. A kind with a grown-up little adds an echo an octave up, half a
step behind (not the drum). A Mythic Glimmerkin carries a tune on top. As each line plays, its singers bob and send up
a note.

On its own the song plays once six seconds after the nest shows, then every three minutes while the player stays, and
only while sound is on and playing, the nest is in view, no sheet is open and the Glimmerkin is awake. Littles has a
card, "The nest's song · n of 6 lines", whose Sing plays it at once, silently when sound is off. Nobody at home: "Nobody
is home to sing." The journal counts `j.songs`. Nothing else is saved, and the notes the littles send up draw on the
nest's own numbers, not `Math.random`.

What's new (71) tells of it. `test/song.py` checks who sings which line, twins, echoes, the Mythic's tune, the card,
Sing, the song starting by itself only when it can be heard, asleep, and nobody home.

### 4.3.11 Grown-up paths

A little grows up (level 6, `GROWN_AT`) into one of three paths, by how it has spent its time (`src/path.js`):

| Path | Grows from | Wears | Its gift |
| --- | --- | --- | --- |
| Adventurer | Quests | A satchel across the body | 2 more stardust from every quest it finishes, on the results as "brought home a souvenir" |
| Player | Little games, little wishes, making up | A pink ribbon bow | 3 more stardust when it asks you to play its game |
| Homebody | Berry treats, tending the garden | A daisy by one ear | Once a local day at the nest, a berry of its kind from the garden (at most three Homebodies) |

Each little counts the experience it gains from each in `did` (`q`, `p`, `h`). Quest experience counts half, since
quests give the most. The path is fixed, as `path`, the first time it is asked for once the little is grown up, which is
the moment it grows up: the grow-up line says "Pip is all grown up, as an Adventurer." A tie goes to the path the
little's personality leans to (bold and bossy to Adventurer; cheeky, dreamy and soft to Player; shy, tidy and peckish to
Homebody), and so does a little with nothing counted, such as one that grew up before paths existed. A grown-up little
keeps the star and tufts of 4.3, and its path goes with it on an adventure.

Before it grows up, a little's sheet has a Growing up section saying what it is leaning to; after, a Grown up section
names its path and gift. A little's sheet shows "grown up, as a Player". `hbDay` keeps the day Homebodies last brought berries.
Nothing here changes quests: an Adventurer's souvenir is stardust on coming home.

What's new (72) tells of it. `test/path.py` checks paths decided by what a little did, personality's lean, the sheet
before and after, what each wears, each gift, once a day, an older save and an adventure.

### 4.3.12 A full nest kept clear

Added 5 December 2026. A late-game nest holds everything at once: eight littles and eggs, an elder, every banner,
lantern and chime, the chime stones, three big builds, keepsakes, the vase, toys, gifts, constellations and the
littles' bubbles. These changes keep it lively without taking anything away. Mockups in the project files,
`nest-declutter/`; `test/fullnest.py` checks them with a save that has everything.

- **Room around the Glimmerkin.** The Glimmerkin is drawn at 0.74, 0.85, 0.92 and 0.96 of the nest's size at its four
  stages (`PET_SIZE`; it was 0.74, 0.87, 1 and 1.08), so it still grows, and the isle has room round it. The party
  stands at 180 and 0 degrees round the nest, either side of the Glimmerkin, and at 60 degrees, its front right
  (`PARTY_ANG`; it was behind it, at 200 and 340, and at 55), far enough apart that a finger never lands on two. A
  tap where littles stand close takes the nearest one; a little standing in front of the Glimmerkin, or over the
  ball, takes the tap before them. Once the rooms of the nest are open (4.3.7) the most
  recent elder sits in its own chair in the sleeping nook, left of the window, with its name under it: it dozes, and a
  tap names it as before, with hearts, and wakes it for a moment. It is no longer drawn at the nest then, and cannot be
  stroked; before the rooms open it rests at the nest as in 4.4.8.
- **One bubble at a time.** The Glimmerkin's bubble (a need or a wish, 4.3.1), a little's wish, a little's game ask
  (4.3.3) and a grown-up little asking to go on an adventure take turns (`BUBBLE_ORDER`). One shows at a time; each of
  the others waits as a small glint, a white bead with a gold star, over whoever is asking. A turn lasts seven seconds
  (`BUBBLE_TURN`) while another is waiting, then the next in that order has the stage; a bubble alone stays. A tap on
  a glint does what a tap on its bubble does, and that bubble has the next turn. Nothing else about the asks changes.
- **A tidy sky.** The observatory and the lantern tower (4.4.16) stand on small far isles at the right and left edges,
  at the height of the bunting's poles and about two thirds of their old size, rather than floating in the sky beside
  the balloon and the gift. The six-form crest (4.4.8.1) is a small ring in the top panel, just after the stage and
  level, instead of hanging over the nest; a tap on it opens its sheet as before. Once both rooms of the nest have
  been visited, their names at the top of the nest (4.3.7) become two small round arrows either side of the three
  dots, each with a 48 px target; until then the names show, so a new player learns them. In a room, "The nest" stays
  a name.
- **Littles fill the rooms.** Once the rooms have been visited, the nest keeps at most two resting littles
  (`NEST_REST`; the party is not counted, and littles the nest is waiting on or busy with count but always stay). When
  the clock's rolls (4.3.7) leave more at home, the last ones go to the nook while it has a free hammock, then to the
  store while it has room. A perch whose littles are all in the rooms is not drawn (it used to float there empty). In
  the nest, a small round face for each little in a room, up to four a side, sits under that room's arrow or name.
  Every 24 seconds (`PEEK_EVERY`) one little in a room, picked at random, peeks in at the edge of the nest on its
  room's side for four and a half seconds (`PEEK_TIME`), leaning in; a tap on it goes to its room.

What's new (news version 92) tells of littles filling the rooms.

What's new (news version 91) tells of the elder's chair.

### 4.4 Quests and worlds

A quest is one generated world on a grid. The player taps a tile to walk, taps anything in the way to send a
little, and taps loot to have one fetch it. Sparks belong to each little, not to the party. In the sheet that
opens to send a little, each little's portrait has the sparks it has left under it, as a number and a row of
pips out of the most it can carry, beside the cost of the job. The world is finished by collecting its star shards,
which wake the exit portal, and stepping through.

**Where to?** The Quest button opens Where to?, in this order: the party as one row of portraits (it scrolls sideways
when there are more littles than fit), one line on Joy, Belly and what the party can do together, then "Friends in
this party" as one folded row, the Rest line when the Glimmerkin is too tired or asleep, and the portals. Under the
portals: how portals drift and how many map pieces there are, Follow a banner, then "Before you go" with the picnic
basket as one folded row, and "Other places", a grid of small tiles for the journey, the garden, Glimmer village and
the requests board, each with a short line. A folded row opens in place with a tap and shows a one-line summary while
shut. Drawn again (a little swapped, a berry packed) the sheet keeps where it was scrolled to. Rearranged on 3 December
2026 so that the portals, the main choice, come first.

- **Sizes.** Nook 5x7 (2 shards), Vale 7x7 (3 shards), Realm 7x9 (3 shards). From the ninth quest about half the
  worlds have a shape of their own instead (4.4.30).
- **World types.** Mossroot, Emberfall, Tidehollow, Cloudspire, Gloamglass, Stonesong. Each has its own
  palette, scenery and home berry.
- **Portals.** Three are on offer. They are replaced after every quest and every 3 hours.
- **Mood.** Joy of 60 or more gives every little one extra spark. Belly of 60 or more allows one Rally per
  quest, which gives each little a spark. A Belly of 60 or more when the party sets out also brings home one extra berry of the world type's
  home berry when the quest is won (not when it is left early), told on the results as "Full belly"; the clover and
  a Bloom little do not double it. What's new (news version 34) tells of it. A notch on each of those two meters marks 60.
- **Blockers.** Six obstacle types, each cleared by one kind of little for 1 spark. Glooms block the way and
  cost 2 or 3 sparks to chase off, less for the kind they fear.
- **Brave or scared.** Each gloom also scares one kind of little, and every kind is scared of exactly one gloom.
  A little whose main kind it scares will not go near it, a boss included: in the sheet that opens to send a
  little its row is greyed out with "Too scared to go near it", and the gloom's own line names the kind it
  scares. A scared little within two steps of that gloom looks worried and trembles. Nothing is lost by it.

  | Gloom | Weak to | Scares |
  | --- | --- | --- |
  | Cinder Gloom | Tide | Bloom |
  | Bog Gloom | Ember | Stone |
  | Gust Gloom | Stone | Glow |
  | Rock Gloom | Bloom | Ember |
  | Thorn Gloom | Gale | Tide |
  | Shade Gloom | Glow | Gale |

  The generator keeps every world finishable: a gloom on the way to the portal never scares the little whose
  sparks were budgeted to chase it off, a boss is never a gloom that scares the whole party and its hearts are
  budgeted only against littles it does not scare, and special finds are not placed behind a gloom that scares
  everyone in the party. Which gloom a boss is comes from numbers of its own, so the rest of a rare world is
  built as before.
- **Boss swipes back.** A boss always eyes one little of the party, picked at random, and while the Glimmerkin is
  within four steps of it that little looks worried under a pulsing pink mark. The boss's sheet names it. After
  any strike the boss survives, it swipes at the little it eyes: that little goes dizzy, with stars circling its
  head, and cannot strike the boss again until another little has struck (its row says "Dizzy. It sits out this
  strike"). A little that strikes while eyed dodges the swipe. Then the boss eyes another little. Dizziness
  changes nothing else: a dizzy little still clears blockers and fetches. The boss never swipes when that would
  leave no other little able to strike (not dizzy, not scared, not holding the moon plate, with a spark left), so
  it never stops a boss from being beaten, and the hearts budget is unchanged. `test/gen.test.js` plays every boss
  this way.
- **Bright finish.** Every spark the party still holds on stepping through the portal is worth 2 stardust. The
  sparks shower up from the littles, the portal says "Bright finish", and the results say how many were left.
  Heading home early gives no bright finish. What's new (news version 17) tells of brave or scared and the bright finish, and news version 18 of bosses swiping back.
- **Moon gate.** Some worlds have a gate that opens only while a little sits on a moon plate. Walking
  through it keeps it open for good.
- **Islets.** Loot on islets can only be reached by a flier.
- **Rare portal.** Three map pieces reveal it. It holds a boss gloom with 2 to 4 hearts, worn down one spark
  per strike, and a guaranteed twin egg on a tile the planned route reaches, even when the nest is full. When the
  nest is full the portal's card says so ("A twin egg waits inside, but the nest is full, so it will turn into
  stardust"), and coming home turns the egg into 12 stardust, with a line on the homecoming sheet saying so, as
  for any egg found when the nest is full.

### 4.4.1 World rules

Once world rules have opened (the third quest, see 4.4.3), each world type has one rule of its own, in every rare
portal too. The rule is named
at the top of the quest; tapping the name explains it, and the first three visits to a world type explain it
as the quest starts. Fallback worlds (see below) have no rule.

| World type | Rule | How it plays | How the generator keeps it finishable |
| --- | --- | --- | --- |
| Tidehollow | Tides | The tide is out for 10 seconds, then in for 7. Sandy flats (3 to 5 a world, two of them on the way to the portal when there is room) can be crossed only while it is out. A walk stops at a flooded flat. A Tide little can freeze a flat for 1 spark, after which it holds at any tide | The plan is made at low tide, which always comes round again. No flat lies under the start, the portal or the moon plate |
| Emberfall | Wildfire | Fire spreads. Burning a bramble wall sets alight every bramble wall and dry thicket touching it, corners included, wave by wave. Dry thickets stand on about 60% of the pillars between paths; burnt, they leave open ground and a new way through. Any gloom (not a boss) beside the blaze runs from it. Half of Emberfall's optional blockers are brambles, so fires have something to spread through | Fire only ever opens ground or chases glooms off, never blocks, so it cannot make a world unfinishable. The plan does not count on it. The generator test burns every bramble (and all the fire spreads to) after the plan and checks the planned route is still all there |
| Mossroot | Slick moss | About half the open floor that is not beside a blocker, gate, door or gloom is slick moss. A step onto it slides on until the next tile would stop the slide or the ground is no longer slick, picking up anything on the way. Nothing that could be picked up waits where the slide cannot stop. Littles slide too | Moss never borders anything that can change, so a slide always ends in the same place whatever has been cleared. Slides make some moves one-way, so at every stage of the plan, and again with everything cleared and opened, the generator checks that every reachable tile still has a way back to the start; a world that could strand the player is thrown away. The generator test repeats that check at every step of its play-through |
| Cloudspire | Gusts | Wind pads come in twin pairs of one colour: one pair in a Nook, two in a Vale or Realm. Stepping onto a pad carries the Glimmerkin, or a little, to its twin, over walls and gaps. One step of the route to the portal is walled off, and the first pair links its two sides | The generator walls off a free step of the route and puts the first pad before it and its twin beyond it, so the plan crosses by gust. Pads stay off the start, the portal, the moon plate and each other, and hold no loot. Pathfinding treats a pad as a step to its twin, so the plan and the generator test use gusts like any other step. The test also checks every pad has a twin |
| Stonesong | Song stones | A song door stands on the way to the portal, as near the portal as the route allows. Its two (Nook) or three song stones, marked with one, two and three dots, lie before it. The Glimmerkin steps on them in order to open the door for good; a wrong stone starts the song again. Tapping a stone walks round the other stones where it can | The stones are placed only where they can be reached without passing the door. When the plan reaches them all, the generator finds an order in which each stone can be walked to from the one before without stepping on another, and numbers them that way. A world with no such order is thrown away. The generator test replays the song in its order |
| Gloamglass | Darkness | Only tiles near a light can be seen or tapped. The Glimmerkin lights 1.5 tiles around it, plus one tile for each Glow little in the party; a little out on an errand carries a small light. Two or three crystal lamps, mostly in dead ends, light up as the Glimmerkin passes and stay lit. Seen tiles stay dimly remembered, and the portal always glimmers. A Glow little's marks on what blocks the way show through the dark | Darkness never blocks a path. The generator test walks each dark world with only the Glimmerkin's own light, stepping only onto tiles already seen, and checks that it reaches every tile of the planned route |

**Every world is proven finishable before it is accepted.** `genWorld` builds a maze, places the blockers on
the route to the exit and budgets them against the sparks the party carries, leaving one spark spare per
little. `planSolve` then replays the intended route. `test/gen.test.js` checks 6,000 worlds on every run, 3,000 more at the deeper depths of a later generation
(4.4.8), 1,500 wild worlds (4.4.18), 3,000 shaped worlds (4.4.30) and 1,500 great worlds (4.4.32).

### 4.4.2 The journey

The long goal. The six world types are six regions, opened one after another. Every journey starts in Mossroot,
the gentlest start, and goes through the other five in an order of its own, rolled from the creature's seed when the
journey starts (`journeyOrder`) and kept in the save as `reg.order`, so it differs between players and between
generations. A save from before the order was rolled has no `reg.order` and keeps the order it was playing:
Mossroot, Emberfall, Tidehollow, Cloudspire, Gloamglass, Stonesong. That is also the order of the BIOMES table.

- **Opening a heart.** Three finished quests in the current region's world type open that region's heart. One
  of the three portals on offer is always in the current region's world type, and says which errand it carries.
  Leaving a quest early does not count.
- **Errands.** Each of those three quests has an errand in place of star shards, so no two journeys ask the same
  things. There are four errands, and a region's three are three different ones of them:

  | Errand | What it asks | Wakes the way out |
  | --- | --- | --- |
  | Lost little | Find a lost little of one kind; it follows you once found, and goes home with you | Finding it |
  | Gather | Gather berries of one kind, each in a gold ring | As many as the world has star shards (2 or 3) |
  | Wake the flowers | Wake sleeping flowers of one kind (the garden's plain flowers, 4.4.7); each stays open | As many as the world has star shards |
  | Carry | Find a keepsake (a silver bell, a singing shell, a glass acorn, a feather letter or a moon pebble) and carry it to a named stone | Finding it, then the Glimmerkin standing on the stone with it |

  Which three, in what order, of which kind, and which keepsake and stone, are rolled from the creature's seed and
  the region, so they differ between players and between generations, and are the same each time the same quest is
  asked for. The errand goes with the next quest counted, in any world of the region's type except a rare portal;
  today's world (4.4.4) carries it too: its map is the same for everyone that day, and only what lies on it differs. The generator sets an errand's things exactly where the star shards would
  go (the carry errand's stone on the furthest of those places from the keepsake), so a world with an errand is as
  finishable as one without, and `test/gen.test.js` plays errand worlds through. A little can fetch an errand's
  thing as it would a shard; only the Glimmerkin can set a keepsake on its stone. Each thing counts as a star shard
  would, for the way out and for stardust, and an errand done gives 10 stardust more. The top of the quest shows how
  the errand is going and the hint says what is left. Nothing is saved for errands: they come from the seed and the
  quests counted. What's new (news version 19) tells of them.
- **The heart.** An open heart appears at the top of the portals as "The Heart of <region>". It is a boss world
  built exactly like a rare portal (a Realm with a boss gloom on the way out, the world's rule, rare gifts and
  a twin egg when there is room) but uses no map pieces. It cannot be entered before it is open. Beating it
  opens the next region; leaving it early keeps it open to try again.
- **The nest grows.** Each region beaten lets one nest piece be built for stardust. The nest widens a little
  with each one. A piece's price goes by where its region comes on this journey: 60, 80, 100, 130, 160 and 200
  stardust for the first region to the sixth.

  | Region | Piece |
  | --- | --- |
  | Mossroot | Moss lining |
  | Emberfall | Ember coals |
  | Tidehollow | Shell rim |
  | Cloudspire | Feather crest |
  | Gloamglass | Glow crystals |
  | Stonesong | Standing stones |

- **The map.** "The journey" opens from Where to? and shows the six regions on a path in this journey's order, the quests done in the
  current one, the current region's three errands with the ones done ticked, and the nest pieces to build. The journal shows the regions opened and the pieces built.

Pieces are decoration only. They do not change care, quests or the balance of the game. A save from before the
journey starts it in Mossroot with nothing counted.

### 4.4.3 A gentle start

A new player meets one thing at a time. Care, plain quests and playing with littles (stroking, tricks, carrying,
toys) are there from the start; the rest opens as quests are finished:

| Finished quests | What opens | Until then |
| --- | --- | --- |
| 1 | Today's world and wishes | Where to? has no today's world, and no wish bubble shows |
| 2 | World rules, and dressing up (4.4.9) | Worlds are built without their rule; the journal has no Wardrobe button and the trader carries no costumes |
| 3 | The journey and big builds (4.4.16) | Where to? has no journey tile, there are no big builds, the journey's region is not held on offer, and quests do not count towards it |
| 4 | Littles together, and the requests board (4.4.13) | Worlds are built without pair blockers, Where to? does not say what the party can do together, and has no requests board |
| 5 | Treats and little wishes, little games (4.3.3), the picnic basket (4.4.14) and choosing what hatches (4.4.15) | A berry dragged onto a little does nothing, no little has a wish, no little asks to play, Where to? has no picnic basket, and no egg can be chosen for |
| 6 | Secret doors and bonus worlds | No world hides a secret door |
| 7 | The garden | Where to? has no garden tile |

The generator takes `noRule` and `noPair` options for this, and `test/gen.test.js` builds worlds with each held
back. When the quest that opens something is finished, a "Something new" sheet tells of it as soon as the
results are closed; an unlock that was never shown (`seen` in the save) is shown at the next start instead.
Moon gates, glooms, twin eggs and world sizes keep the steps they already had. The rule's own explanation at
the start of a quest now counts the first three visits made while the rule applies (`j.rules`).

**What's new.** A returning player is shown, once, a "What's new" sheet of the changes they have not yet been
told of. Each entry carries the news version it came in, and the save keeps the last version shown (`news`).
An entry about something still locked for that player is left out; its unlock sheet tells of it later. The "?"
sheet has a "What's new" button that shows every entry. A save from before the gentle start counts what it has
already reached as shown, and gets the news only if it has finished a quest. Being told of something in the news
counts as its unlock being shown.

The sheet shows up to three of the newest entries the player had not yet seen in full, under "Lately" (the newest one
when every entry was seen before), then "Earlier · N" as a list of titles with their icons; a tap on a title opens its
words in place, and another closes them. Rearranged on 3 December 2026 (every entry had been shown in full, over 20
screens when opened from the "?" sheet).

**How it works.** The "?" sheet holds the game's tips in six topics, each a row naming the tips inside: Looking after
your Glimmerkin, Quests, Littles, The nest, Out and about, and Collecting. One is open at a time, the first to begin
with; a tap opens another and closes the one before, or closes the open one. A tip that matches no topic goes under the
last. Got it, What's new, Keep a copy, (in the Google Play app) Bring in and (on the hosted site and in the app)
Notes stay pinned at the bottom. Rearranged on
3 December 2026 (the tips had been one list of about ten screens).

### 4.4.4 Today's world

Once a player has finished a quest, Where to? has one extra portal at the top of the list: today's world. It is
built from the local date alone (its seed, world type and name), so every player is sent to the same world that
day; as with every world, the generator fits the blockers to the party that goes. It is a Vale, follows its world
type's rule, and counts towards the journey and wishes as any quest there does.

Finishing it pays the usual stardust and 10 more, once a day. After that its card says it is done until the next
local day. Leaving early does not count, and it can be tried again. The save keeps `today` (`day` and `done`), and
the journal counts the days it was finished (`j.days`).

### 4.4.5 The seasons and December's gifts

The nest follows the real calendar, by the local month, northern seasons: winter is December to February, spring
March to May, summer June to August, autumn September to November. Nothing here changes care, quests or the
balance of the game.

| Season | At the nest |
| --- | --- |
| Winter | Snow falls, lies on the isle and along the rim of the nest. The trader carries two frostberries for 10 stardust, as a fifth item |
| Spring | Blossom petals drift down |
| Summer | Seeds float up on warm air |
| Autumn | Leaves tumble down |

**Frostberries.** Kept in the pantry (`pantry.frost`) and fed like a berry: 15 Belly, 8 Joy and 1 bond. A
frostberry does not change the creature's colours or count towards its Mythic form, and it is not a treat for a
little. The journal counts those eaten (`j.frost`).

**December's gifts.** From the 1st to the 25th of December a wrapped gift floats on a small cloud under the moon,
with the number waiting on it. Tapping it opens the oldest waiting gift; a gift missed waits for the next visit,
counted from the 1st, or from the day the creature hatched if that was in the same December. What is inside is
rolled from the year, the day and the creature's seed, so it is the same on every device: two frostberries
(30%), three of one berry (25%), 15 stardust (15%), a tool (10%), a chime stone while there is room (10%,
otherwise 15 stardust) or a starfruit (10%). The 25th holds a starfruit and three frostberries, and a paper crown (4.4.9) until one is owned. The save keeps
`advent` (`y` the year, `got` the days opened), and the journal counts gifts opened (`j.gifts`).

### 4.4.6 Secret doors and bonus worlds

Once secret doors have opened (the sixth finished quest, see 4.4.3), about one world in four hides a small
shimmering door. Behind it is a bonus world: a short world, one to three minutes, that plays in a way of its own
and has no sparks, blockers or star shards.

**The door.** The generator puts it on a quiet tile that the planned route reaches, so it can always be walked
to: open floor with nothing on it (it may take the place of a berry), never slick moss, a sandy flat, a wind pad,
a lamp, a song stone, the start, the portal or the moon plate. It picks a dead end, or a tile off the way to the
portal, where one is free. The door is rolled from numbers of its own, so the rest of the world is the same with
or without it. Rare portals, a region's heart and fallback worlds never hide one. Today's world can.

**Going through.** Walking onto the door, or tapping it, opens a sheet that names the bonus world and offers
"Not now" and "Step through". Walking past it does nothing. The door leads to the bonus world this player has
visited least (`j.bonus` counts visits by world), so all of them come round; ties are settled by the world's seed.
The quest waits exactly as it was left, with its tide clock stopped. A door is used up once stepped through.

**Inside.** The top of the screen shows the bonus world's name, "Bonus world", a count of progress and the name of
its way of playing, which opens its rule when tapped. The bar holds "Back to the quest", which leaves early with
what was earned so far, beside any button of the bonus world's own (Starweave's "Start again", Wanderlings' "Go"). Nobody can lose a bonus world: there are no lives and no failure screen.

**Coming back.** When the bonus world ends, a sheet says what was earned. It is added to what the quest has found
so far, and goes home with the rest when the quest ends (so leaving the quest early halves its stardust, like any
other). The game goes back to the quest where it was left. Two keepsakes are the exception and go straight to the nest: a constellation from Starweave and a chime stone
from Skyglide. Nothing else about a bonus world is saved except the count of visits, which the journal shows; like a quest, one in progress is not kept if the page is closed.

**Every bonus world is built by code and checked to be fair.** Each has a generator in `src/core.js`, and
`test/bonus.test.js` checks the door's placement over 3,000 worlds and each generator over 1,500 seeds.

| Bonus world | You | How it plays | How the generator keeps it fair | Pays |
| --- | --- | --- | --- | --- |
| Starfall | Catch | The Glimmerkin and its party ride a cloud for 60 seconds while motes of light fall. Dragging anywhere moves the cloud. A mote is worth 1 point, or 2 when it is the colour of a kind in the party (those have a ring round them; four motes in ten are rolled from the party's kinds). About one drop in twelve is a star shard, which goes in a jar. Small glooms fall too: bumping one wobbles the cloud and tosses up to 3 points' worth of motes back up, to be caught again nearby | Drops come 0.45 to 0.95 seconds apart. Each mote or shard is close enough to the one before to reach at 0.8 sky-widths a second (the cloud itself manages twice that), and a gloom lands at least 0.3 of the sky's width from the straight line between the two drops either side of it, where the reach of a catch is 0.13. So a run that catches everything and bumps nothing always exists; the test replays it | 1 stardust per 5 points and 1 per shard, at least 10 and at most 30. Leaving early pays the same without the least |
| Night garden | Arrange | A 5 by 5 garden bed holds 6 to 9 sleeping buds, each ringed in the colour of the kind of little it needs. Three littles are placed on it: the party, with wild littles of other kinds joining when the party is smaller than three. A bud opens the moment a little of its kind reaches it, and each kind reaches in its own pattern: a Cinderkit the four tiles beside it, a Lanternbug the four at its corners, a Pebblit the four tiles two steps away in a straight line, a Sproutling the three tiles above it, a Puddlefin its whole row and a Zephyrmoth its whole column. A twin reaches in both its patterns. A little is dragged onto a tile, or tapped and then a tile tapped; it cannot stand on a bud, and can be moved freely. The tray shows each little's pattern. After 30 seconds with no new bud open, the right tile for one little glimmers | The generator stands the three littles on the bed first and sets two or three buds for each only on tiles it reaches, so an answer always exists. It then counts every other way to place them and keeps a garden with exactly one answer, trying up to 240 beds (about 24 gardens in 25 have one answer; the rest have the fewest it found) | 8 stardust and a berry for every two buds of a kind, rounded up. Leaving early pays 1 stardust for each open bud |
| Hide and seek | Find | A scene three screens wide, drawn from the world type's own scenery, with nine hiding places along it: single pieces of scenery, clumps of it, and pools. Five littles hide, each behind a place of its own: the party, and wild littles of any kind to make up the five. Dragging looks left and right; arrows at the edges show where there is more. Each hider shows a part of itself, over the top of its cover, round one side, or out of the water. Tapping that part finds it: it hops out in front and is named. A tap on anything else does nothing. There is no clock. After 20 seconds without a find, the nearest hiding place still in use rustles, and the top says which way it is | Hiding places are spread evenly along the scene with a little jitter, never nearer than 0.15 of a screen to the next. Each hider is set so that at least three tenths of it shows past its cover, and none shares a place. The test checks every scene for that | 3 stardust a find. When all five are found, one wild little (picked by the generator) leaves an egg that hatches its own kind; with the nest full it is 12 stardust instead. The egg is kept as `kinds` on the egg, as a friends' egg is |
| Starweave | Join | Fourteen bright stars mark the outline of one little of the party (picked by the world's seed), its two ear tips included, among dim stars that cannot be touched. Starting on any star, dragging from star to star lays a thread. The thread stretches only to a star within reach, and may not cross itself or visit a star twice; the stars it can reach from where it is are ringed, and a refused star says why (too far, or it would cross). Lifting the finger keeps the thread. Tapping a star already on the thread rubs it back to there, and Start again clears it. A thread with no star left in reach says so. When all fourteen are joined the thread closes and the little appears in the stars. There is no clock | The stars are sampled in order round the little's own body outline. The reach is 1.3 times the longest gap between neighbours, so going round the outline, from any star and either way, is always a thread that can be drawn and never crosses itself, while more than half of all pairs of stars are out of reach. The test checks every sky for that | 12 stardust. The first time for each little its constellation is kept (`sky`: the little's `id`, `kind`, `kind2`, `seed` and `name`, and the sky's seed `ws`) and drawn small and faint over the nest at night, between the balloon and the moon; the journal counts them. Leaving early pays 1 stardust for every three stars joined and keeps nothing |
| Skyglide | Fly | The Glimmerkin glides across the sky for 45 seconds, the party trailing behind. Holding a finger anywhere rises and letting go sinks; the flight starts on the first touch, or after 2.5 seconds. Dewdrops lie along one line through the sky, with four wind rings on it, each worth 3 dewdrops. Brushing a storm cloud bounces the flier away and shakes one dewdrop loose, and the flight goes on. The top and bottom of the sky only stop the flier. A Gale little in the party tows the Glimmerkin on a wisp of cloud; without one it hangs under a balloon. The flight ends on an island | The line never climbs or falls faster than half of what the flier can do, and every storm cloud is at least 0.27 of the sky's height from it. The test flies every sky with a flier that only holds when it is below the line: it must gather at least 95 in 100 of the dewdrops and every ring, and touch no cloud | 5 stardust and 1 more for every four dewdrops. About one island in three holds a chime stone, while the nest has fewer than eight; it goes straight to the nest. Leaving early pays 1 stardust for every four dewdrops |
| Wanderlings | Steer | A board of 6 by 7 tiles with a burrow, a nest, rocks, and up to three tiles that are shut: brambles, a pool or a gap. Five wanderlings leave the burrow one after another and all walk the same way: straight on, turning right when they cannot go on (left if right is shut too, back if both are). Three littles are placed to steer them: the party, and wild littles to make up three. A little is dragged onto a tile, or tapped and then a tile tapped; it cannot stand on a rock, the burrow, the nest or another little. A Cinderkit burns away brambles it stands in, a Puddlefin freezes a pool and a Sproutling bridges a gap; only they may stand there. A Pebblit blocks its tile like a rock. A Zephyrmoth sends them the way it faces, and turns a quarter when tapped. A Lanternbug draws any wanderling that sees it along a clear row or column to its tile, once. A little with two skills uses both, but a Pebblit only blocks. A dotted line shows where they would walk as things stand. Go sends them. If they do not reach the nest nothing is lost: the littles can be moved and Go pressed again, as often as wanted. After two runs that fail, or 40 seconds, a tile glimmers for one little that is not yet in its place | The generator lays a way from burrow to nest, gives each little one job on it (a corner to make, or a shut tile to open), and puts rocks at the other corners. It keeps a board only if its stored answer brings the wanderlings home in at least 8 steps and, in nearly every board (97 in 100), they do not get home with any one little missing. Nothing is ever shut that no little present can open. The test checks every board for that | 15 stardust and an egg of the wanderlings' kind; with the nest full, 12 more stardust instead. Leaving early pays nothing |


| Group | Items | Where they come from |
| --- | --- | --- |
| Tools (single use) | Bridge seed, spark lantern, moon key, scare-bell; one that would help glows in the bag (4.4.10) | Chests (45% hold one, or 25% when the player already holds 3 or more of that tool: `TOOL_PLENTY`), the trader |
| Charms | Ember ring, feather, lucky clover | Worlds (12%), rare portal, the trader |
| Toys | Bouncy ball, music box | Worlds (15%), the trader |
| Decorations | A lantern, banner and wind chime for each world type: 18 in all. A full set of three gives every little an extra spark in that world type | That world type (50%), the trader |
| Chime stones | Up to 8; each adds a note to the tune the nest plays, once there are two, and the tune helps the Glimmerkin rest | Worlds (24%), the trader |
| Starfruit | Leaves a permanent mark; once all 8 are on, gives a little a mark of its own | Worlds (22%), the trader |
| Map pieces | Three reveal the rare portal | Worlds (30%), the trader |
| Frostberries | Belly and Joy, no change of colour | December's gifts, the trader in winter |
| Eggs | Hatch a little when rubbed warm; 15% are twins after 3 quests | Worlds (the first always; after that only about one ordinary world in three may hold one, `EGG_CHANCE`, so about one quest in six finds an egg), rare portal, the trader |
| Costumes | Something to wear (4.4.9) | The knitted scarf when the wardrobe opens; the trader, some only in their season; the 25 December gift; Halloween week; the six-form crest (4.4.8.1); four neighbour hearts (4.4.29) |

Special finds are only ever placed where the current party can reach.

**Swap an egg.** Once the nest and the burrow (4.4.7) are both full and an egg waits in either, the trader's sheet
opens with "Swap an egg": the trader knows a family who would love one, and gives something for quests in return.
The eggs are shown in a row, nest first, each marked Nest or Burrow; the player picks one (the first to start with)
and then a swap: 2 moon keys, 2 bridge seeds, a map piece (while there are fewer than 3) or 2 spark lanterns. The
egg goes, the things come, and the journal counts swaps (`j.swaps`). With no burrow, or room left anywhere, there is
no swap. What's new (22) tells players who have the garden.

**Chime stones** circle above the nest. Once there are two or more, the nest plays a slow tune by itself, about
a note a second (half that while the Glimmerkin sleeps), wandering between the stones' notes; each stone glows
as its note plays. A single stone stays silent. The stones hush while the nest's song (4.3.10) plays and pick the
tune up again two seconds after it ends. The first time the tune plays, a toast says "Chime stones sing.
Find more and the nest's tune grows." (`j.chimeTold`). Tapping a stone plays its note and says which of the 8 it
is, and, with only one, that one more starts the tune. While the tune plays it helps the Glimmerkin rest: asleep,
Rest fills a tenth faster for each stone (`chimeRest`), so 8 stones fill it in a little over half the time.

**Stardust** is both bond progress and a wallet. A finished quest pays its loot, 3 per shard and 15 more
(30 for a rare portal or a region's heart). Leaving early pays half.

**The trader** arrives by balloon after the first finished quest, then on about three days in five, with
four items that change each visit. Prices run from 12 (a tool) to 90 (a twin egg).

**The journal** records every kind of little, world type, gloom and item met or found. It opens on a contents page:
the generation line, three counts (quests finished, wishes granted, littles at home), a line with little wishes, days of
today's world and December gifts, then a row of shortcuts (Friends, Little games, Neighbours on the hosted site,
Wardrobe, Take a picture) and a row for each of its pages with a short line, and, where the page has things to find, a
bar and a count summed from its headings ("12 / 36"):

| Page | What it holds |
| --- | --- |
| Littles | Kinds met, the Littles book |
| Worlds and glooms | World types, glooms, working together, bonus worlds |
| Things you found | The requests board's counts, tools and charms, rare finds, trials, big builds, decorations |
| The journey and the story | The journey's regions and pieces, the story of the glooms |
| Family and forms | Mythic forms, starfruit marks, the family |
| Garden and visitors | The flower book, the visitor book |
| Wardrobe | What has been found to wear |
| Pictures and the nest | Tricks, games at the nest and keepsakes, pictures, littles away on adventures |

A page with nothing in it yet has no row. A tap opens the page in place; the title bar names it and has a back arrow,
and the page ends with "Back to the journal", which the back button also takes. A picture, a selfie or a chapter opened
from a page goes back to that page. Rearranged on 3 December 2026 (it had been one long scroll with its buttons at the
end).

### 4.4.7 The garden

Once the garden has opened (the seventh finished quest, see 4.4.3), the player has a garden of their own: a place
to walk round, plant and tend. It is for beauty and collecting. It costs no sparks and no Rest, has no clock that
can be missed, and gives nothing that changes care, quests or the balance of the game, apart from the small Joy of
sniffing a flower or playing (see Play in the garden) and the experience a little earns by tending.

**The way in.** Where to? has a tile, "The garden", under Other places, which says how many flowers wait to be tended,
or how many are in bloom. A tap takes the Glimmerkin and its party (up to three) there. A sleeping Glimmerkin
must be woken first. The bar holds "Seeds", which shows the seed tray, "Map", which shows the garden map, "Things",
"Play" (see Play in the garden) and "Back to the nest". Walking onto the garden gate, where the visit starts, also goes home.

**The place.** The garden's first quarter is 17 tiles by 22, several screens across, and the view follows the Glimmerkin. A hedge
runs all round it, four tiles deep to the left, right and top, where the hidden places are, and the ground beyond
the view is drawn as more hedge, so it has no edge to see. It is a grid of
three by four glades, each up to five tiles across; where two glades have no hedge between them they make one
lawn. Stepping-stone paths join the glades, most often with a way round in a loop. One glade away from the gate
has a pond, and lone trees stand here and there. The sky's hour dims the garden at night, as it does the nest, and
the season dresses it (see Night and the seasons below).

**Walking.** A tap on grass or path walks the Glimmerkin there by the shortest way, the party trailing behind in a
line. Hedges, trees, the pond, beds, a wild flower and a seed pod cannot be walked on. A tap on a bed, or on the
way in to a hidden place, walks to the nearest tile beside it.

**Each garden is its player's own.** `genGrounds` in `src/core.js` builds it from the creature's seed, so every
player's garden is laid out differently and a player's garden is the same on every visit and every device. Only
what the player has done there is saved. A garden is kept only if every tile of grass and path can be walked to
from the gate and every bed has a tile beside it that can; `test/grounds.test.js` checks 4,000 gardens, and that
a seed gives the same garden twice. It also checks that the first four hidden places of one seed are as they first shipped, that each hidden place is cut off while shut, has a way in
that can be walked up to, and that with all four open every tile, bed and find is in reach. Beds are numbered in the order they are placed, and the save names a bed by its
number: a change to `genGrounds` must leave the numbered beds of every seed where they are. The test holds the
first ten beds of three seeds as they first shipped. The hidden places are added by a second step with random
numbers of its own, and their beds are numbered after the first ten, so adding them moved nothing.

**Beds and seeds.** Ten patches of soil lie in four rows: two rows of three and two of two, side by side, each row
in a glade of its own where there is room. The seed tray holds seeds by kind. The first visit brings a gift of six,
one of each kind. A tap on empty soil opens the tray; choosing a seed plants it.

**Flowers.** There are 21: six plain flowers, one per kind, and fifteen crosses of two kinds (see Crosses below).
The six plain ones:

| Kind | Flower | In the garden, a little of this kind |
| --- | --- | --- |
| Ember | Emberflare | Warms the soil |
| Tide | Dewcup | Waters it |
| Stone | Quartzrose | Loosens the soil |
| Bloom | Fernstar | Coaxes it along |
| Gale | Breezebell | Fans it with a breeze |
| Glow | Lanternlily | Shines on it |

A flower has four stages: seed, sprout, bud and bloom. Before each step it must be tended, and shows a bubble with
the sign of the kind of little it needs until it is. A plain flower needs its own kind every time. A cross needs
its two kinds in turn: the first, then the second, then the first again. A lily, which is any of the six flowers
with Glow in them, needs a Glow little's light for its last step whichever turn it is. Once tended it reaches the next stage 40 minutes later, by the real clock, whether or
not the game is open. So a flower takes three tends and about two hours. Nothing wilts: a flower that is not
tended waits, and a bloom stays until it is picked.

**Tending.** A tap on a flower that waits tends it:

- A little of the kind it needs in the party (a twin counts for both its kinds) runs over and does its job. This gives the
  little 1 experience, for up to three tends a local day (`tend` on the little: `day` and `n`).
- With none in the party, a sheet says so and offers to let the Glimmerkin tend it instead, or to leave it. A
  flower the Glimmerkin has tended grows as fast, but will not glimmer.
- A flower that has waited an hour is tended by any little of the kind it needs that the player has, at the nest
  or in the party, without being asked. This counts as tending by the right kind. It is worked out from the clock when the
  garden is next looked at, so a flower planted and left with a little of its kind is in bloom about five hours
  later. On arrival a line says who helped or what has bloomed.

**Glimmering.** A flower tended at every step by a little of the kind it needed opens glimmering: brighter, with a
glow and sparkles.

**A bloom.** A tap on a bloom offers three things. Sniffing it makes the Glimmerkin happy and gives 2 Joy, at most
once in 25 seconds. Picking it gives two seeds of its kind and frees the soil, so seeds never run out and the
garden slowly fills. Moving it lifts it, roots and all: it rides above the Glimmerkin until a tap on an empty bed
sets it down, still in bloom, or a tap on its own bed puts it back. A taken bed is refused. Leaving the garden puts
it back. The sheet also says what the bloom is doing with the flower beside it.

**Crosses.** Two beds are neighbours when they lie side by side in a row. Two blooms on neighbouring beds make a
seed between them:

| The two blooms | The seed |
| --- | --- |
| Two different plain flowers | A cross of both kinds: an Emberflare beside a Dewcup gives an Embercup |
| Two of the same flower, plain or crossed | That flower |
| A crossed flower beside any other flower | None. A cross only ever mixes two kinds |

The seed is ready one hour after both are in bloom side by side if the player has a Gale little, at the nest or in
the party, to carry the pollen, and after a day if not, so every player gets crosses in the end. It goes straight
to the seed tray, with a line that says so, and the pair starts again. It is worked out from the clock when the
garden is next looked at, at most one seed a pair each time. While a pair is making a seed, motes of pollen drift
between the two blooms. Moving a bloom starts its clock again with its new neighbours.

A cross is named from its two kinds in the order Ember, Tide, Stone, Bloom, Gale, Glow: the first gives the start
of the name (Ember, Dew, Quartz, Fern, Breeze, Lantern) and the second the end (flare, cup, rose, star, bell,
lily). The fifteen are Embercup, Emberrose, Emberstar, Emberbell, Emberlily, Dewrose, Dewstar, Dewbell, Dewlily,
Quartzstar, Quartzbell, Quartzlily, Fernbell, Fernlily and Breezelily. A cross is drawn from both: the first kind
gives the outer petals' shape and colour, the second the inner ring, and it carries the small touches of both (an
Ember flame, Glow motes, Gale seeds on the wind, a Stone glint). In the save a cross's `el` is its two kinds joined
with a plus, such as `ember+tide`.

**Night and the seasons.** Night in the garden runs from 8 in the evening to 6 in the morning by the player's own
clock. The look of a visit is set by the hour it starts.

- **Lilies open at night and fold by day; every other flower opens by day and folds at night.** A folded bloom is
  still a bloom: it can be sniffed, picked, moved and crossed, and it counts for a flower lock.
- **A lily's bud opens only after dark.** Its last step takes 40 minutes like any other, but if that ends in the
  day the bud waits and opens at 8 that evening. This is worked out from the clock, so a player who only plays by
  day finds the lily grown the next morning, folded for the day. A line says so when the bud is tended or tapped.
- **The seasons** reach the garden as they reach the nest (4.4.5): the same snow, petals, seeds or leaves drift
  across it, snow lies on the hedges and trees in winter, blossom dots them in spring, and leaves turn on some of
  them in autumn. Flowers grow the same in every season.

**Hidden places.** Every garden has six. The first four are described here and the two that came later below. Each is a room of three tiles by three in the deep hedge to the left, right
or top, with one way in. Until it is found a hidden place is drawn as hedge, cannot be tapped, and is not walked
into. A tap on its way in walks the Glimmerkin up to it. Once open it stays open for good. The first four are
hidden in three ways, and every garden has at least one of each:

| Way | What shows in the hedge | How it opens |
| --- | --- | --- |
| Overgrown | Brambles or a boulder | A little of the kind that clears it in a quest (Ember for brambles, Stone for a boulder) is in the party. Without one, a line says which little could, by name if the player has one |
| Walk-through | Hedge hung with vines, with three fireflies | It only looks solid. The Glimmerkin pushes through |
| Flower lock | A stone door with a flower carved on it | That flower is in bloom anywhere in the garden. Otherwise a line names the flower |

Nothing in the garden is spent to open one, and each needs only a little or a flower every player can come by.

Each of a garden's first four hidden places holds a different one of four things:

| It holds | What it is |
| --- | --- |
| Two more beds | Two patches of soil like any other |
| Rich soil | One bed. A flower grown in it opens glimmering whoever tends it |
| A wild flower | One of the six, always in bloom. A tap takes one seed from it, and it has another three local days later |
| A seed pod | Three seeds, of kinds set by the garden. It is emptied once |

Which way each place is hidden, what it holds, and the kinds of its lock, wild flower and pod all come from the
creature's seed.

The fifth and sixth hidden places are the same in kind in every garden, and are added by a third step with random
numbers of its own, so the first four stay where they were:

| Way | What shows in the hedge | How it opens | It holds |
| --- | --- | --- | --- |
| Night only | Moonflowers across a gap, shut tight by day | A tap after dark, when the moonflowers are open and glowing | Two more beds |
| Season only | An arch of bare twigs, grown shut | A tap in its season, when the arch is in blossom, flower, gold leaf or frost. The season comes from the creature's seed, and a tap at another time names it | A wild crossed flower, which gives a seed of its cross every three days |

Both stay open for good once opened. So a garden has fifteen beds once everything is found. The season-only place
can take most of a year to come round; the map shows where it is all the while.

**The garden map**, from "Map" in the bar, shows the garden from above: hedge, lawn, paths, the pond, the gate,
beds with a dot in each flower's colour (larger when in bloom), and where the Glimmerkin stands. A cloud with a
question mark lies over each hidden place not yet found, so the map says where to look but not how to get in.
Under it is a list of the places found and what each holds. The top of the screen counts "Hidden places 1 of 6".

Flower locks that need a cross are not built. A lock's flower is always a plain one.

**The six quarters.** The garden is six quarters, one for each region of the journey, in the order of the first
journey, kept in the save as `reg.quarters` (BIOMES order for a save from before), so a quarter keeps its region and
look whatever later journeys do. A visitor of one world type comes to the quarter of that type. The
garden described above is the first, open from the start. Each further quarter is a garden of its own, made by
`genGrounds` from the creature's seed and the quarter's number (`quarterSeed`), with its own fifteen beds and six
hidden places, in its region's colours: gold grass and russet hedges for Emberfall, sea green for Tidehollow, pale
for Cloudspire, violet for Gloamglass, grey for Stonesong.

- **The far gate.** Every quarter but the last has a gate in the top of its hedge, placed by a step of the
  generator with random numbers of its own, clear of the hidden places. A tap walks the Glimmerkin up to it. It is
  barred until the next quarter is open, and then a tap goes through, arriving at that quarter's own gate.
- **A quarter opens when its region's heart is beaten** on the first journey (4.4.2): the second quarter with the
  second region's heart, and so on, each quarter in its region's colours. A shut gate names the heart it waits for, and the line after beating a heart says
  its quarter has opened. Mossroot's heart opens no quarter, because the first quarter is open already.
- **The gate at the bottom** of a further quarter leads back to the quarter before, arriving below its far gate.
  "Back to the nest" goes home from any quarter.
- **Everything is shared but the ground.** Seeds, the flower book and the littles are the same in every quarter.
  Flowers grow, are tended by littles at home, and cross in every quarter whichever one is being walked, and Where
  to? counts blooms in all of them. A bloom being moved is put back if the Glimmerkin changes quarter.
- The top of the screen names the quarter, and the map shows the quarter being walked.

**The flower book** is a section of the journal: all 21 flowers, the six plain ones and then the fifteen crosses,
with how many of each have bloomed and a mark on those that have bloomed glimmering. A flower not yet grown is a
grey outline with a question mark. It also says how many hidden places have been found of the 36 in all six
quarters, and how many seeds have been made by crossing.

**The vase.** A picked flower stands in a vase on the front rim of the nest, to the left of the Glimmerkin, for 24
hours by the real clock from the moment it was picked. It is drawn as the bloom it was, glimmering if it glimmered.
The vase holds three: a fourth flower takes the place of the oldest, and the toast on picking says which made
way. A tap on the vase opens a sheet that lists each flower with how long it stays fresh and a button to take it
out, so the player chooses what to show. A flower taken out or past its day is gone; picking still gives its two
seeds as before. The vase is shown, empty or not, once the garden is open and a flower has been picked. It is there
to look at: it gives no Joy, experience or stardust.

**A flower crown.** When the vase holds two or three flowers, its sheet offers "Weave a crown". A sheet shows the
flowers and how long they stay fresh, and says if a hat will come off; "Weave it" takes every flower out of the
vase and weaves them into a crown the Glimmerkin wears on its head. The crown takes a hat's place: weaving takes
off a hat being worn, and putting on a hat in the wardrobe takes the crown off, with a line that says so. Littles
and elders are not given one. It stays fresh as long as its oldest flower would have in the vase, a day from when
that flower was picked, and then is gone; the vase's sheet says how long it has left and offers "Take the crown
off". The crown is drawn from its own flowers, glimmering where they glimmered, on a green twist. On a Wildcrown
the flowers sit on its own crown of flowers; on another Mythic, or a head with something on top already, the crown
perches to one side as a hat does. A picture taken while it is worn keeps it for good. It is saved as `pet.crown`:
`els` (the flowers), `gl` (which glimmer) and `at` (when the oldest was picked), with `keep` on a picture's copy.

**Garden things.** Four things can be set down in the garden: a garden bench, a lantern post, a bird bath and
stepping stones. The wandering trader sells them: once the garden is open, on a day the trader is in, there is an
even chance that one garden thing is added to the end of the day's wares for 20 stardust. It is rolled from random
numbers of its own, so the rest of the wares are what they would have been. A player can own three of each kind,
held and set down together, and a kind already owned three times is not offered. Things, on the garden's bar,
lists what is held; a tap on one sets it down on the square the Glimmerkin stands on, which must be grass or path
with nothing on it already. A tap on a thing set down walks to it and offers to pick it up again, which returns it
to those held. Things can be set down in any quarter and in an open hidden place. They block nothing: the
Glimmerkin and littles walk over the square as before. The lantern post glows after dark. The bench can be sat on
and the bird bath splashed (see Play in the garden); apart from the Joy that gives, they give no experience or stardust.

**Play in the garden.** The garden is for playing in as well as growing. None of this is saved, and the only thing
it gives is 1 Joy, at most once in 25 seconds (whatever the play), on top of sniffing a flower.

- **Littles at play.** When the Glimmerkin has stood still for 3.5 seconds, with no sheet open and no bloom being
  carried, the littles in the party wander off one at a time, 1.3 seconds apart, to do something of their kind
  within seven steps. Walking, or lifting a bloom, calls them all back into line. A twin plays as one of its two
  kinds, set by its seed, and as the other if the first has nothing near.

  | Kind | What it does |
  | --- | --- |
  | Tide | Jumps in the pond and splashes about, with ripples. With no pond near, it hops about |
  | Ember | Dozes on a bench, with z's. After dark it warms itself beside a lantern post. With neither, it dozes on the grass |
  | Gale | Chases petals round the Glimmerkin: blossom in spring, petals in summer, leaves in autumn, snow in winter |
  | Stone | Stacks pebbles, one, two, three |
  | Bloom | Rolls in the grass beside a flower in bloom, or where it is if none is near |
  | Glow | Glows a little brighter, with fireflies round it after dark |

  Littles spread out: each goes to a tile that neither the Glimmerkin nor another little at play has taken, and
  two never share a bench. A little tending a flower finishes first.
- **A tap on a little** makes it hop and chirp, and a line says how it is getting on ("Pip splashes about in the
  pond. Splash!"). A little busy tending is left alone, and so is a tap on soil, a door or a garden thing.
- **A tap on a lone tree** walks the Glimmerkin up to it, and it shakes the tree: the season's blossom, petals,
  leaves or snow come down, and a Gale little in the party comes to chase them. Trees in the hedge are hedge.
- **A tap on the pond** walks the Glimmerkin to its edge. Ripples spread, and a Tide little in the party jumps
  in; without one, the Glimmerkin dips a toe in.
- **The bench and the bird bath.** The sheet of a bench set down offers "Sit down": the Glimmerkin sits on it until
  it next walks. The sheet of a bird bath offers "Splash", and a Tide little in the party squeals with delight.
- **Hide and seek.** "Play" on the garden's bar opens a sheet with "Hide and seek", which needs a little in the
  party. The littles in the party run off and each hides in its own place, chosen afresh each game: behind a lone
  tree, in the hedge, or behind a bed with a bud or bloom, three to fourteen steps from the Glimmerkin, with a tile
  beside it that can be walked to, and never in a hidden place not yet found. Places are spread apart and of
  different kinds where the garden allows. A hidden little shows a clue: peeking round the tree, or the top of its
  head and ears above the hedge or among the flowers. Twenty seconds after the last find, "hee" and a note rise
  from each place still hiding a little, with a chirp; after forty, the littles peek further out. A tap on a hiding
  place walks the Glimmerkin up to it and finds the little ("Found you, Pip! Two more are hiding."). The top of the
  screen reads "Hide and seek" and "Found 1 of 3". There is no timer and no way to lose. Finding everyone gives 3
  Joy, and each little 1 experience, counted with the three a day that tending gives. "Play" during a game offers
  "Call them out", which ends it with no reward. Leaving the garden or changing quarter ends it too. Hidden littles
  do not wander off to play. Nothing of it is saved.
- **Visitors.** Twenty-four small creatures, drawn in code, come to the garden, drawn by what is there:

  | Visitor | Comes to | When |
  | --- | --- | --- |
  | Flame moth | An Ember flower, or a cross with Ember, in bloom | Day |
  | Dewdrop butterfly | A Tide flower in bloom | Day |
  | Pebble beetle | A Stone flower in bloom | Day |
  | Bumblebee | A Bloom flower in bloom | Day |
  | Breezefly | A Gale flower in bloom | Day |
  | Lantern moth | A Glow flower in bloom | Night |
  | Patchwing (rare) | A crossed flower in bloom | Day |
  | Glimmerwing (rare) | A glimmering bloom | Any |
  | Rainbow butterfly (rare) | All six plain flowers in bloom in the quarter | Day |
  | Robin | A bird bath set down | Day |
  | Hedgehog | A bench set down | Any |
  | Lamp moths | A lantern post set down | Night |
  | Pond frog | The pond | Day |
  | Duckling (rare) | The pond | Any |
  | Little owl | A lone tree | Night |
  | Ladybird | Open grass, in spring | Day |
  | Grasshopper | Open grass, in summer | Day |
  | Squirrel | A lone tree, in autumn | Day |
  | Snow bunny | Open grass, in winter | Any |
  | Ember salamander | Open grass in the Emberfall quarter | Any |
  | Shell crab | Open grass in the Tidehollow quarter | Any |
  | Sky finch | Open grass in the Cloudspire quarter | Any |
  | Glass moth | Open grass in the Gloamglass quarter | Any |
  | Rock lizard | Open grass in the Stonesong quarter | Any |

  A flower visitor comes to a flower with its kind in it, plain or crossed. When a quarter is walked into, each
  visitor that has somewhere to be comes with a chance of 7 in 10 (3 in 10 for a rare one), each to its own place,
  and at most five come at once. The roll comes from the garden's seed, the quarter and the hour by the clock, so
  leaving and coming back within the hour finds the same visitors, and the next hour may bring others. Flyers
  hover round their flower or thing; the others sit by it. A visitor not yet in the visitor book has a twinkle
  above it. A tap on a visitor walks the Glimmerkin up to it and watches it: a flyer comes to rest on its head for
  three seconds, and a line says what it is doing. The first time, the line ends "New in the visitor book!".
  Watching gives Joy as play does. `garden.seen` counts, by visitor, how many times each has been watched.
- **The visitor book** is a section of the journal, after the flower book: "The visitor book · 7 of 24", then all
  24 visitors in the order of the table above. One that has been watched shows its picture, its name and how
  many times it has been watched. One not yet watched is a grey shape with a question mark and a clue to where it
  comes, such as "Ember flowers", "Lone trees, at night" or "Tidehollow quarter".

The save keeps `garden`: `beds` (by bed number: `el` the kind, `st` the stage from 0 to 3, `t` when it was last
tended or 0 while it waits, `w` since when it has waited, `gl` whether it can still glimmer), `seeds` (by kind),
`grown` (blooms by kind), `glim` (kinds that have bloomed glimmering), `gift` (the first seeds were given), `open`
(hidden places found, by number), `wild` (by hidden place, the local day its wild flower last gave a seed) and
`pods` (seed pods emptied, by hidden place) and `pairs` (by two neighbouring bed numbers such as `3:4`, when their
blooms last made a seed). `seeds`, `grown` and `glim` are keyed by flower, plain or crossed. Those are the first
quarter's; `more` holds, by quarter number 1 to 5, the same `beds`, `open`, `wild`, `pods` and `pairs` for each
further quarter the player has walked into. `vase` is the list of picked flowers at the nest, oldest first, each
with `el`, `gl` (it glimmers) and `at` (when it was picked). `held` counts garden things bought and not set down,
by kind (`bench`, `lamp`, `bath`, `stones`), and `things`, in `garden` for the first quarter and in each entry of
`more`, holds those set down, by the number of the square (`y * W + x`). The
garden keeps `seen` too, by visitor id, the times each visitor has been watched. The
journal counts flowers bloomed (`j.flowers`), picked (`j.picked`) and seeds made by crossing (`j.crossed`).

**The burrow.** A snug home in the garden for 8 more littles and eggs. Things, on the garden's bar, offers "Dig a
burrow" for 150 stardust (`BURROW_PRICE`), dug on the open grass or path where the Glimmerkin stands, in whichever
quarter. It is drawn as a grassy mound with a round door, a lit window and a smoking chimney, and is set down like a
garden thing (`things[k] = 'burrow'`), so everyone walks past it as before. Walking up to it opens its sheet: a
picture of the inside (a stove, a round window and eight nooks with whoever lives there), how many of the 8 places
are taken, the littles and eggs in the burrow, each with "To the nest", and, while there is room below, the littles
and eggs at the nest, each with "To the burrow". A little coming up to a full nest swaps places with one the player
picks, and takes its place in the party if that one was in it. The last little at the nest cannot go down. Eggs
wait in the burrow without warming; one is hatched by bringing it up to the cradle. A little's own sheet at the nest
has "Move to the burrow" while there is room, Littles says how many live in the burrow, and quest results say when
an egg went there. By day up to three of the burrow's littles (`BURROW_OUT`) play on open ground beside it, a
different three each hour; at night they are inside. "Move the burrow" picks it up with everyone in it (`held.burrow`)
and Things sets it down again. Its littles and eggs are kept in `burrow` (`littles`, `eggs`), apart from `littles` and
`eggs`, so the nest, the party and quests see only the nest's. Old saves have `burrow: null`. What's new (21) tells
players who have the garden.

### 4.4.8 A new generation

The long goal after the journey. A Glimmerkin that has finished the journey and become Mythic lays an egg, and the
player can hatch it into a new Glimmerkin that grows and travels the journey again. The old one does not leave: it
becomes an elder and stays at the nest. Nothing the player owns is lost, and nothing in quests, care or the balance
of the game changes. Each generation is a fresh creature with its own look, form, wishes and favourite spot, and
the family slowly collects all six Mythic forms.

**The starlit egg.** The moment the Glimmerkin is Mythic and every region of the journey is beaten (in either
order), it lays a starlit egg: gold, with a slow shimmer, sitting in the nest beside it rather than in the cradle.
It does not count towards the eight littles and eggs. A "Something new" sheet tells of it, with a What's new entry
for players who already meet both. There is only ever one, and it waits for good: the player chooses when, or
whether, to hatch it.

**Hatching.** It is rubbed warm like any egg. When it is warm a sheet asks first, because hatching cannot be
undone: "<name> will become an elder. It stays at the nest, and everything you have stays too. Your new
Glimmerkin starts as a Hatchling, and the journey starts again at Mossroot." It offers "Not yet" and "Hatch".
"Not yet" leaves the egg warm.

**What starts again**, for the new Glimmerkin only:

- The Glimmerkin itself: a new name and seed, bond back to Hatchling, needs at 62 Belly, 55 Joy and 100 Rest, no
  diet, no berries eaten, no form, no tricks.
- The journey: the current region goes back to Mossroot with no quests counted, the other five come in a new order
  rolled from the new creature's seed, and each heart has to be beaten again. Nest pieces already built stay built.
- Everything rolled from the creature's seed rolls afresh: its wishes, favourite spot, the trader's days,
  December's gifts and the journey's errands (4.4.2).

**What carries on**, because it belongs to the nest, not to one creature: every little with its level, friends and
eggs; the pantry, stardust, tools, charms, toys, decorations, chime stones, map pieces, keepsakes, constellations,
pictures, the vase and the wardrobe (4.4.9); everything opened by the gentle start (4.4.3), which counts quests the player has finished,
not the creature; the journal; and the whole garden, with every quarter that was ever opened.

**What it inherits.** The new Glimmerkin hatches with a little of its parent: its colour before any diet starts
from the elder's colour, nudged by up to 20 degrees of hue from its own seed, and it carries the elder's most recent
starfruit mark, if it had one, as a mark of its own. A trick the elder knows takes three praised tries to learn
instead of five, because the elder shows it how.

**Its own form.** A Mythic form is reached as it is now (4.2), from what this Glimmerkin ate and where it went.
Visits counted towards a form are this Glimmerkin's own, from the day it hatched, so an elder's travels do not pull
its child towards the same form. The journal says which forms the family already has, so a player can steer each
generation towards one it lacks.

**The elder.** Elders have no needs: they never get hungry, bored or tired, and nothing is asked of them. The most
recent elder has its own chair in the sleeping nook (4.3.7, 4.3.12), left of the window, where it dozes and wakes for
a tap. Before the rooms of the nest open, it rests on a cushion of cloud behind the nest, on the side away from the
vase, drawn at three quarters of the Glimmerkin's size in its Mythic form. Earlier elders are not drawn at the nest; they are in the family tree. An
elder can be stroked, with hearts and a purr, and a tap names it with its form and generation. It sleeps when the
Glimmerkin sleeps, joins the bedtime pile, and is in pictures. It never goes on a quest or into the garden.

**Deeper worlds.** A later generation's worlds hold more, so the second journey is not a walkover for a family whose
littles have grown and whose bag is full. The generator takes a depth (`deep`): 0 for the first generation, 1 for
the second and 2 from the third on, where it stops so it never becomes a grind.

| Depth | Most blockers on the way to the portal | Chance of a gloom on the way | Most hearts on a boss |
| --- | --- | --- | --- |
| 0, first generation | 5 | 45% | 4 |
| 1, second generation | 6 | 60% | 5 |
| 2, third generation on | 7 | 75% | 6 |

Everything else about building a world is the same: blockers are still budgeted against the sparks the party
carries with one spare per little, so every world is still proven finishable, and depth 0 builds exactly the worlds
it always did. With a party of three grown littles (5 sparks each) after 30 quests, a world has on average 4.6
blockers on the way at depth 0, 5.4 at depth 1 and 6.0 at depth 2, and a gloom on the way in 45%, 60% and 73% of
worlds. Today's world and rare portals go deeper too. The hatching sheet says the worlds go deeper, and the family
tree in the journal says how deep.

**Later journeys.** Rewards are the same on every journey. Beating a region's heart again adds a
small star to that region's nest piece, up to five, one for each generation that beat it. A nest piece not yet
built when the egg hatched can still be built on any later journey, once that region's heart is beaten again.

**The family tree** is a section of the journal: one entry for each generation, oldest first, with its name, form,
when it hatched and became an elder, and how many quests it finished, drawn small in its last look. From the second
generation on, the journal names the Glimmerkin's generation ("Second generation") and the HUD shows it before the
stage, short for the narrow top bar ("Gen 2 · Hatchling"). When the family
has had all six Mythic forms, the nest gains the six-form crest (4.4.8.1).

#### 4.4.8.1 The six-form crest

The crest is the family's reward for having had every Mythic form. Every form a Glimmerkin learns counts (4.2.3), so
one Glimmerkin can finish the set, after about 25 quests as a Mythic.

- **Where.** A small gold ring with a light of each form's colour, in the top panel just after the stage and level
  (4.3.12). It hung above the nest until December 2026.
- **The moment.** The first time the family has all six, a sheet, "The whole family", says which Glimmerkin
  finished the set and shows the six forms, each with the Glimmerkin that first brought it home (elders oldest first,
  then the current Glimmerkin). It comes at the nest when nothing else is open: straight after the Glimmerkin
  becomes Mythic there, or after the quest that made it Mythic, or when the "A new form" sheet that finished the set
  is closed, or at start-up. It is shown once.
- **The gift.** 300 stardust and the six-form circlet for the wardrobe (4.4.9), given once, when the set is
  finished. A save that already had all six forms gets both when it loads, and the moment at start-up.
- **Tapping the crest** in the top panel opens "The six-form crest": the same six forms and who brought each one home, and the date
  the family finished the set.
- **The journal's** family section says the crest has hung over the nest since that date.

Saved as `crest`: `at` (when the set was finished), `by` and `form` (the Glimmerkin that finished it and its form)
and `told` (whether the moment has been shown). It is none until then.

#### 4.4.8.2 The Prismheart

A seventh Mythic form, so that every generation after the crest still has a form to reach for.

- **Who can.** Any Glimmerkin, once the family has earned the six-form crest (4.2.4).
- **How.** At bond level 10 it becomes a Prismheart instead of its usual form when all of these hold: it has eaten
  at least 4 of every kind of berry (`pet.ate`), the least-eaten kind at least three quarters as often as the
  most-eaten, and it has visited every world type (its own visits, `pet.visits`). Otherwise the usual pull decides
  (4.2). Diet, starfruit and frostberries count as they always do.
- **Looks.** Its body turns slowly through every colour, six lights of the forms' colours circle it, and a gem split
  into the six colours sits on its brow.
- **The journal**, for a Glimmerkin that can become one, adds a seventh cell and says how close it is: the least- and
  most-eaten kinds and how many world types it has visited. The "Mythic forms" heading reads "6 of 6" once the crest
  is earned.
- **The family.** A Prismheart elder is named with its form like any other, and its village cottage takes the
  village's default colour. It does not count towards the six: the crest, and "Forms in the family: N of 6", count
  only the six.
- **Hatching.** Under the crest, the "A new Glimmerkin" sheet says the new one can become a Prismheart and how.

`FORMS.prism`, `prismBalance` and its limits (`PRISM_MIN`, `PRISM_SHARE`) live in `core.js`.

**The save.** `S.pet` stays the Glimmerkin being cared for now, so nothing that reads it changes. New fields, each
with a default in `afterLoad`:

| Field | What it holds | Default for an older save |
| --- | --- | --- |
| `gen` | Which generation `S.pet` is, from 1 | 1 |
| `elders` | Past Glimmerkins, oldest first: `name`, `seed`, `xp`, `diet`, `marks`, `form`, `tricks`, `born`, `done` (when it became an elder) and `quests`, and `wear` (4.4.9) when it is dressed | Empty |
| `heir` | The starlit egg while it waits: `seed`, `warm`, `at` (when it was laid) | None, or laid at load when the Glimmerkin already qualifies |
| `crest` | The six-form crest (4.4.8.1): `at`, `by`, `form`, `told` | None, or earned at load when the family already had all six forms |
| `nestSeed` | The seed the garden is built from. `gardenSeed` and the season-only hidden place read this, not `S.pet.seed` | The current `S.pet.seed`, so every existing garden stays exactly where it is |
| `reg.most` | The most regions ever beaten. A garden quarter opens on this, so a new journey never shuts a quarter | `reg.i` |
| `reg.stars` | Stars on each nest piece, by region | Empty |
| `pet.born`, `pet.q0`, `pet.visits`, `pet.hue0` | When this Glimmerkin hatched, the quest count then, its own visits by world type, and its inherited colour | `createdAt`, 0, none, none |

For the first generation `formFor` keeps using the journal's visits (`j.biomes`), so no existing creature's form or
lean changes; from the second on it uses `pet.visits`. Elders are a few hundred bytes each, like pictures.

Pictures (4.3.1) keep the elder at the nest as `el`, drawn behind the Glimmerkin.

The egg is an unlock of its own (`family` in 4.4.3's list), opened by the egg rather than a count of quests, so the
"Something new" sheet tells of it, and What's new (news version 14) tells a player who already qualifies.

**Tests.** `test/family.py` checks that a qualifying save is given the egg on load, that hatching keeps every
little, item and garden bed and every open quarter, that a second-generation Glimmerkin's form comes from its own
visits, and that a save from before this loads unchanged with a garden identical to the one it had.

### 4.4.9 Dressing up

The Glimmerkin can be dressed up, for fun only: nothing worn changes care, quests, wishes or the balance of the game.
The wardrobe opens with world rules, after two finished quests (4.4.3), and gives a knitted scarf to start. What's
new (news version 15) tells a player who is already past that point.

**Where things are worn.** One thing on the head, one at the neck and one on the face, and the ghost sheet over
everything. Wearing a second thing in
the same place takes the first off.

| Costume | Worn | Price | Where it comes from |
| --- | --- | --- | --- |
| Knitted scarf | Neck | Free | Owned as soon as the wardrobe opens |
| Round spectacles | Face | 20 stardust | The trader |
| Explorer's hat | Head | 30 stardust | The trader |
| Wizard's hat | Head | 35 stardust | The trader. The star on its tip glows brighter after dark |
| Bobble hat | Head | 30 stardust | The trader, in winter only |
| Paper crown | Head | Free | The gift on 25 December (4.4.5), once |
| Sou'wester | Head | 30 stardust | The trader, in spring only |
| Straw sun hat | Head | 30 stardust | The trader, in summer only |
| Star sunglasses | Face | 25 stardust | The trader, in summer only. Not drawn while the creature sleeps |
| Acorn cap | Head | 25 stardust | The trader, in autumn only |
| Ghost sheet | Over everything | Free | Turns up by itself in Halloween week, 24 to 31 October |
| Flower garland | Neck | 3 favours | The requests board only (4.4.13): six little flowers, one of each kind |
| Starry bow | Head | 3 favours | The requests board only (4.4.13): a big ribbon bow with stars on it |
| Trial cape | Neck | Earned | Ten trials won (4.4.17): a short deep violet cape with a gold star at the clasp |
| Six-form circlet | Head | Earned | The six-form crest (4.4.8.1): a thin gold band with a light of each form's colour |
| Circle sash | Neck | Earned | Circle one complete (4.2.5): a gold sash across the body with a jewel of each form |
| Neighbour's neckerchief | Neck | Earned | Four neighbour hearts (4.4.29), on the hosted game: red with white spots and a heart at the knot |

**Seasonal costumes.** Each season (4.4.5) brings its own. On every day the trader comes in that season it carries
one of the season's costumes not yet owned as an extra item, after the all-year one if there is one; in summer it is
one of the two. Once owned, a seasonal costume is kept for good and can be worn all year; only the finding is
seasonal, and a missed season comes round again. The gift on 25 December holds a paper crown as well as its starfruit
and frostberries, until the crown is owned. In Halloween week, a few seconds after the game opens, the ghost sheet
turns up in the wardrobe with a toast. The ghost sheet is worn over everything, as a fourth place: it covers the body
with holes for the eyes, and ears, wings and crowns poke out above it; a hat, scarf or glasses can still go on top.
The wardrobe's dimmed card for a costume not yet owned says where it comes from. What's new (news version 16) tells
of them.

**The trader** carries one all-year costume not yet owned on about one day in three (35%), as an extra item. It is rolled
with its own random numbers, so the rest of the day's wares are as they were. A costume already owned is never
offered again, and once all are owned the trader carries none.

**The wardrobe** is opened from the journal's Wardrobe button. It shows the creature as dressed now, then a card for
each costume owned with Wear, or Take off for one being worn; a costume not yet owned is shown dimmed, with where it
comes from. While there is an elder (4.4.8) the sheet has two buttons at the top to choose between the Glimmerkin and
the elder.

**How costumes are drawn.** Procedurally, like everything else, by `drawCreature` itself from the look (`wear`
on the look `petLook` builds), so the nest, the garden, quests, pictures, icons and the family tree all show what is
worn with nothing else to change. Each costume follows the body as it breathes and bobs. A hat sits between the
ears. When something already sits on top of the head (a Mythic form's crown, crest or plume, a diet feature such as
a flame or halo, antlers, or the crest, halo or antennae marks), the hat perches to one side instead, smaller and
tilted, so the creature keeps what it earned.

**A new generation.** The wardrobe belongs to the nest and carries on. The elder keeps whatever it was wearing when
it became an elder, and can be dressed and undressed from the wardrobe like the Glimmerkin. The new Glimmerkin
hatches wearing nothing. The two can wear the same costume at once: owning one means the family has it.

**The save.** `wardrobe`: the costumes bought, by id (the scarf is not listed; it is owned whenever the wardrobe is
open). `pet.wear` and `wear` on an elder: what each is wearing, `{ head, neck, face, body }`, left out when nothing is
worn. A picture (4.3.1) keeps `wear` on its `pet` and `el`. An older save loads with an empty wardrobe and nothing
worn.

**Tests.** `test/wardrobe.py` checks that the wardrobe opens after two quests with the scarf, that only what is owned
can be worn, that wearing and taking off change the look, that the trader carries costumes not yet owned and never
one already owned, that every costume draws, that a hat perches on a busy head, that a picture keeps the outfit,
that hatching keeps the elder's outfit and starts the child bare, that the elder can be dressed on its own, and that
an older save loads with nothing worn; and that the trader carries the season's costumes on every day it comes, that the
25 December gift holds the paper crown once, that the ghost sheet turns up in Halloween week only, and that the star
sunglasses come off for a nap.

### 4.4.10 Using what you carry

Tools, charms and other finds are easy to collect and easy to forget. This part of the game makes them plain to see
and gives them work to do. Nothing here can stop a world being finished.

**A tool that would help glows.** During a quest the tools in the bag at the top of the screen light up gold, with a
slow pulse, while something they would help with is in reach (it can be walked up to now):

| Tool | Glows while |
| --- | --- |
| Bridge seed | A pool or chasm that has not been crossed is in reach |
| Scare-bell | A gloom that is not a boss is in reach |
| Moon key | The world's moon gate is still sealed and in reach |
| Spark lantern | A little in the party is out of sparks (and not holding the moon plate) |

The bag is checked a few times a second, from three seconds into the quest so the start's own toasts come first. The
first time each tool ever glows a toast says how to use it ("Your bridge seed can cross the pool or chasm in reach.
Tap it and plant the seed."), once per tool for good (`j.toolTold`). Tapping a tool in the bag says what it does, and
what it would help with now if it glows. A glow changes nothing else: the tool is used as before, from the sheet of
the thing it works on, or from a little's sheet for a spark lantern. What's new (news version 27) tells of it.

**Treasure vaults.** After three finished quests, about one world in three (`VAULT_RATE`) hides a treasure vault:
a wooden door with a glowing lock plate, in a mossy stone arch set in a wall. A round badge over it, with a pulsing
gold ring, shows the tool that opens it. The vault is a wall still, so nothing walks through it, and it is always
off the way: the world is finished with or without it.

- **Where.** The generator picks a wall between two paths (never a pillar, never the wall a gust carries you over)
  beside ground the planned route reaches, so it can always be walked up to once the way is clear. Rare portals, a
  region's heart and fallback worlds never have one. It is rolled from numbers of its own, like the secret door, so
  the rest of the world is the same with or without it.
- **Its lock.** One of the four tools, picked by the world's seed from the tools the player holds as the quest
  starts, or from all four when they hold none. Each lock reads differently: a moon lock (moon key), thorny roots
  over the door (bridge seed), a gloom asleep against it (scare-bell), pitch dark inside (spark lantern).
- **Opening it.** Tapping the vault opens its sheet: what holds it shut, a line that it is off the way, "Use a
  tool" with the tool and how many are left, and the party greyed out with why a little cannot help ("Only a moon
  key opens a moon lock"). With no such tool the row says "You have no moon key. The trader sells them."; with no
  way to it yet it says to clear a way first. Using the tool spends it, swings the door open (a lit room with a
  chest, for the rest of the quest) and shows "The vault opens" with what was inside. Tapping it again says it is
  empty.
- **Inside.** 25 to 35 stardust, added to what the quest has found (so leaving early halves it, like any other),
  and two different rare finds that go straight to the nest and the "Found" list: a charm, a starfruit, a map piece
  (while there are fewer than 3) or a chime stone (while there are fewer than 8). What is inside is rolled from the
  world's seed. The journal counts vaults opened (`j.vaults`) beside Tools and charms.
- **Its tool glows.** While a vault is in reach and the player holds its tool, that tool glows in the bag like any
  other help, and its first glow says "Your moon key opens the treasure vault in reach. Tap the vault."

**Locked worlds.** After four finished quests, each time the portals are rolled there is about one chance in four
(`LOCKED_RATE`) of a fourth kind of portal under Where to?: a locked world, which needs one or two of the tools the
player holds as it is rolled. A lock is a blocker on the way to the portal that no little can open, only its tool:

| Tool | Its lock |
| --- | --- |
| Bridge seed | A wide chasm, right in front of the portal, ringed in gold: "Too wide for any little to cross, even a flier" |
| Moon key | A double moon gate: two tall stone gates, sealed together by a moon lock |
| Scare-bell | A giant gloom, fast asleep across the way, too big to chase off |

- **The card.** A lilac border, the world type's picture with a gold padlock on it, "Locked world", the world type
  and size, "You will need" with each tool and what it is for ("Bridge seed, for a wide chasm"), that they are set aside when you go and stay yours if you leave early,
  and "Inside: a treasure vault, always." When a tool it needs is no longer held, the card is greyed out and says
  so ("You no longer have a moon key. The trader sells them."), and the world will not open. A locked world is a
  vale, has a world rule like any other, counts towards the journey like any portal of its world type (with its
  errand), and is used up on going.
- **Kept for it.** Going sets one of each needed tool aside (`kept` on the quest, never saved: nothing is spent
  until a lock is opened, so closing the page loses nothing). In the bag a kept tool shows "1 kept" in mint, and it
  cannot be spent on anything else in that world: not a pool, a gloom, the moon gate or the vault. A badge over each
  lock shows its tool, and a kept tool glows while its lock is in reach ("Your bridge seed is kept for the wide
  chasm in reach. Tap it."). A lock's sheet greys out every little ("Too wide to cross", "Only a moon key opens it",
  "Too big to chase off") and offers the kept tool ("Plant your bridge seed. Kept for this world."). Opening a lock
  spends the tool. Leaving early keeps whatever was not spent.
- **The first time.** The first time each kind of lock comes into reach, a card opens over the world: "Something
  new: a wide chasm", the lock with what it is, and under "What opens it" the tool with what it does and "You
  brought one, kept for this lock." Each kind is explained once for good (`j.lockTold`), and its first glow is
  then not toasted as well.
- **Always a vault.** A locked world always has a treasure vault, locked with a tool held beyond those kept, or any
  tool when there is none to spare.
- **How it is built.** The generator takes the locks (`locks`) before anything else on the way: the wide chasm on
  the last step before the portal, the others on other steps of the route. They are critical blockers, so the planned
  route opens them with their tools, and special finds treat them as opened. Each lock is the only way through: with
  every other blocker cleared, every gate and door open and every thicket burnt, the portal is still out of reach
  while that one lock stands (`lockHolds`). A layout where a shortcut or a gust gets round a lock is dropped for
  another, as any layout that fails a check is. Locks are added to the blockers after
  the list the generator rolls from is taken, so no other world can ever have one, and a world without locks is
  built exactly as before. The journal counts locked worlds visited (`j.locked`) beside Worlds.
- **Tests.** `test/gen.test.js` asks for one or two locks in about one world in seven and checks each lock is there
  once, on the route, as its own blocker, the wide chasm beside the portal, and each one on its own the only way
  through; it plays them through by opening each lock with its tool. What's new
  (news version 29) tells of locked worlds.

What's new (news version 28) tells of vaults. `test/gen.test.js` asks for a vault in about half its worlds and checks
each one stands in a wall between two paths, beside ground the planned route reaches, and never on a gust's wall.

**Tests.** `test/items.py` checks that each tool glows when its target is in reach and not before, that a glow
fades once the target is dealt with, that the first glow of each tool explains itself once, and that tapping a tool
in the bag says what it does; and that a vault is drawn with its badge, that its sheet offers the tool or says why
not, that opening it spends the tool, gives the stardust and two finds and counts it, that an open vault is empty,
and that the finds come home on the homecoming sheet; and that a locked world's card lists what it needs, that going sets those tools aside, that the first time each kind of lock is in reach a card says what opens it, once, that a kept tool cannot be spent on anything else, that each lock takes its tool and no little, that with the locks open the way out is clear, that leaving early keeps the tool, and that without the tool the card says so and the world will not open.

**Two-step puzzles.** After five finished quests, about one world in four (`PUZZLE_RATE`) sets a puzzle in a wall
beside ground the planned route reaches, like a vault (never on the vault itself): something opened by two things
used one after the other, each a different thing, where working out the order is the puzzle.

| Puzzle | First | Then |
| --- | --- | --- |
| Sunken chest: a chest at the bottom of a rocky pool, a gloom asleep on top | Ring a scare-bell: the gloom flees | A flier (a Gale little, or one wearing a feather) dives for it, for a spark |
| Dark cave: a cave mouth, pitch dark inside | Light a spark lantern: a chasm shows across the floor | Plant a bridge seed: a vine bridge grows across |

- **Only what can be opened.** The generator is told which puzzles the player could open as the quest starts
  (`puzzles`): the tools held beyond any a locked world keeps, and a flier in the party for the dive. A world
  with neither has no puzzle. Like the vault, it is rolled from numbers of its own and stays a wall, so the world is
  finished with or without it.
- **Its sheet.** Tapping it shows what it is, "It is off the way. Two things open it, one after the other: work out
  which comes first.", and both things in an order set by the world's seed, not the right order. Using the wrong
  one first spends nothing and says why ("Too dark to see where to plant it. Light the cave first."). The right one
  first spends its tool, changes the picture and says what it showed. A badge over it shows the next thing, and its
  tool glows in the bag while it is in reach.
- **Inside.** 30 to 45 stardust and two rare finds, as a vault, under "Worked it out". The journal counts puzzles
  worked out (`j.puzzles`) beside Tools and charms.
- **Tests.** `test/gen.test.js` asks for a puzzle in about a third of its worlds and checks each stands in a wall
  between two paths beside ground the route reaches, never on the vault, and is one of those asked for.
  `test/items.py` checks who can open what, the wrong order, the right order and what is inside, for both.

**Keepsakes at work.** Things that only sat at the nest have a job in quests:

- **Chime door.** After six finished quests, about one world in four (`RELIC_RATE`) sets a keepsake place in a
  wall beside the route, like a vault and never on the vault or a puzzle, picked from those the player can use
  (`relics`). A chime door needs three chime stones or more: a stone door with glowing notes that hums a tune of
  three notes (four with six stones or more), set by the world's seed from the player's stones. Its sheet has
  "Listen to the tune" and one button for each chime stone; playing the tune back opens it, a wrong note says "Not
  quite. Listen again, then play it back." and starts over. Nothing is spent. Inside: 25 to 35 stardust and one
  find (a charm, a tool, or a map piece while there are fewer than 3). The journal counts them (`j.songs`).
- **Starfruit shrine.** Needs a starfruit in the pantry: an alcove with an empty stone bowl. Offering a starfruit
  fills every little with sparks and gives each one more for the rest of the quest (`j.shrines`).
- **Banners.** Under Where to?, "Follow a banner" lists the world types whose banner the player owns. Picking one
  calls a portal to that world type (a vale) in place of a portal that the journey, a wish or a little's wish is
  not holding on to, once each time the portals drift (`portals.banner`, `j.banners`). When all three portals are
  held, the list gives way to a line saying no banner can call a portal just now, and that banners can call again
  when a wish is granted or the portals drift.
- **Tests.** `test/gen.test.js` asks for a keepsake place in about a third of its worlds and checks each stands in
  a wall beside the route, never on the vault or the puzzle, and is one of those asked for. `test/useful.py` checks
  who can use what, the chime door's tune, the shrine and a banner.

**Making carried things more useful.** Things that only looked nice, or did little, each have a job (20 November 2026):

- **Lucky clover.** Berries found while its wearer travels come in twos, on top of a Bloom little's doubling.
- **Ember ring.** Its wearer will go near a gloom that scares its kind: the gloom's sheet offers it and it fights
  as any other little (the sparks cost one less as before). A boss still swipes; the ring only adds who can strike.
- **Chime stones.** See 4.3.1: the tune helps the Glimmerkin rest faster while it sleeps.
- **Decorations.** A full set for a world type (its lantern, banner and wind chime) gives every little an extra
  spark in that world type, on top of high spirits. The quest opens with a toast saying so, and the journal names
  the full sets under Decorations.
- **Starfruit.** Once the Glimmerkin has all 8 marks, a little's sheet offers "Feed it a starfruit" (from the
  pantry): the little gets one mark at random for good (`mark` on the little, kept on its adventures and in
  pictures), shown under Starfruit on its sheet. The journal counts them (`j.littleStars`). The Glimmerkin's last
  mark, and a starfruit eaten after, say so.
- **Spares.** The trader's sheet has "Sell spares" when the player holds more than one of a tool or a loose
  charm: each spare tool sells for 6 stardust and each spare charm for 20, and while there are fewer than 3 map
  pieces a spare charm can be swapped for a map piece instead. One of each is always kept. The journal counts
  them (`j.sold`).

What's new (news version 30) tells of these. `test/useful.py` checks each one.

### 4.4.11 The story of the glooms

Added 20 November 2026. The journey (4.4.2) carries a story in six chapters, about why the glooms are gloomy and
where their light went, in `src/story.js`. It changes nothing in the balance of the game: calming a gloom costs
exactly what chasing it off did, and every world is built and budgeted as before.

**Chapters.** One chapter opens for each heart the player has ever beaten (`reg.most`, so a new generation
beating the hearts again opens nothing new), six in all:

| Chapter | Title | What it tells |
| --- | --- | --- |
| 1 | The lamp that went out | Every gloom once had a light of its own. When the great lamp over the isles went out they lost their way. They are lost, not cross |
| 2 | Where the light went | The lamp's light scattered through the worlds as star shards, which is why gathering them wakes the way home |
| 3 | Wick | The first gloom was a Lanternbug who stayed out too late looking for the lamp |
| 4 | The keepers | Glimmerkins were the lamp's keepers, each handing it on to its child, which is why an elder stays at the nest |
| 5 | Why they gather at the hearts | The light runs deepest at a world's heart, so the oldest and most lost glooms gather there |
| 6 | The lamp relit | With the last heart the lamp glows again, and every gloom calmed remembers |

A chapter that has come due is told when the results sheet closes (after any "Something new"), or at start-up
after What's new and any unlock. Several due at once (a save from before the story that has already beaten hearts)
are told one after another with a "Next chapter" button. The teller is the village's storyteller (4.4.12), else the
most recent elder, else the wandering trader. The save keeps how many have been told (`story.told`).

**Calming.** Once chapter 1 has been told, a little sent to a gloom calms it instead of chasing it off. The sheet
says "Calm it", the cost in sparks, who is too scared and who it fears are all as before, and so are the stardust
and the scare-bell (which still sends a gloom running). A calmed gloom turns pale and round-eyed with its light
back in its chest, steps aside and fades away. A boss beaten this way is calmed too. Each calmed gloom is kept by
kind and the world type it was met in (`calmed`: `g`, `b`, `at`, the last 60) and counted (`j.calmed`,
`j.calmedBoss`).

**Calmed glooms visit.** Six more visitors come to the garden (4.4.7), one for each kind of gloom, on open grass and
as a rare visitor, only once a gloom of that kind has been calmed. Its line says where it was calmed. They join the
visitor book once calming has begun, so a player who has not reached the story sees the book as before.

**The journal** has "The story" with the chapters told so far, each opening again with "Back to the journal", and
how many glooms have been calmed. Once calming has begun, "Glooms chased off" is called "Glooms met".

What's new (news version 37) tells of it. `test/story.py` checks the chapters, calming, the visitors and the
journal.

### 4.4.12 Glimmer village

Added 20 November 2026, in `src/village.js`. A place for the family's elders (4.4.8), opened by the first elder. It
changes nothing in care, quests or the balance of the game. Elders still have no needs, and nothing in the village
ever asks anything of the player.

**Opening.** Once there is an elder, a "Something new" sheet tells of the village (or What's new, news version 38,
for a player who already has one), and Where to? has a "Glimmer village" tile beside the garden's. It opens a scene of
its own (`scene` "village") with the quest header (name, number of elders and the generation, a hint) and a bar of
"Elders", "The fire" and "Back to the nest". The back button leaves it as it leaves the garden.

**The scene.** A meadow under a sky that follows the local hour (day, dusk from 17:00 to 8:00, night from 20:00 to
6:00), with a cottage for each of the six most recent elders round a fire, coloured by the elder's Mythic form, each
elder standing by its own, labelled with its name and role. Up to four grown-up littles play round the fire. Tapping
an elder opens its sheet; the fire, the stall and the board open theirs.

**Roles.** An elder's sheet shows its form, generation and quests, and the four roles. Tapping one gives it; a role
is held by one elder at a time, so giving it moves it; tapping it again takes it back. Saved as `village.roles`, by
the elder's place in `elders`.

| Role | What it does |
| --- | --- |
| Gardener | Once a local day, on walking into the garden or the village, tends one flower anywhere in the garden that is waiting to be tended, as a little of its kind would, and says so (`village.tended`). A flower bed is drawn by its cottage |
| Storyteller | Sits by the fire. Tapping the fire gives a short tale of the family and the chapters of the story of the glooms told so far (4.4.11), each with "Back to the fire". It tells the story's chapters from then on |
| Trader | Keeps a striped stall with one thing a week the wandering trader never carries: a costume out of its season that is not yet owned, else two frostberries out of winter, else a starfruit, at the trader's price. It can be bought once that week (`village.stall`: `week`, `bought`) |
| Lamplighter | Lights strings of lanterns between the cottages at dusk and at night, and keeps a board by its cottage with the three latest pictures from littles away on adventures (4.3), each opening as in the journal |

What's new (news version 38) tells of it. `test/village.py` checks the opening, the roles, each role's work, leaving
and the save.

### 4.4.13 The requests board

Added 28 November 2026, in `src/requests.js`, so that what the player collects has somewhere to go. Once it has opened
(the fourth finished quest, see 4.4.3), Where to? has a tile, "The requests board", beside the garden's and the
village's: how many of today's three requests are filled (the board itself shows the favours to spend). Its border turns
gold when a request can be filled now. Nothing on the board can be lost or missed for good.

**Requests.** Each local day friends of the nest pin up three, rolled from the day and the creature's seed the first
time the board is looked at that day and kept as `req` (`day`, `list`, `done`), so they are the same all day. Who asks
is the wandering trader, a little or an elder by name, or a garden visitor once it has been watched. Each asks for
one thing with a reason, such as "Pip would love 5 Tideplums for a pie.":

| Request | How many | Favours | Offered |
| --- | --- | --- | --- |
| Berries of one kind | 4 to 8 | 1 | Always (twice as likely as the rest) |
| Stardust | 30 to 60 | 1 | Always |
| A tool | 1 or 2 | 1 | Always |
| A starfruit | 1 | 1 | Always |
| A charm of a kind the player holds loose | 1 | 2 | While a loose charm is held |
| An egg | 1 | 2 | While an egg waits in the nest or the burrow |
| Seeds of one plain flower | 3 | 1 | Once the garden is open (twice as likely) |
| Two frostberries | 2 | 1 | In winter, or while two are held |

No two requests a day are of the same kind, except berries of different kinds. A request shows how many the player
has; one that cannot be filled yet is greyed out with "3 of 5". "Give" takes what it asks for and gives its favours;
an egg is taken from the burrow first, then the egg in the nest that is least warm. A request is filled once, and one
not filled simply goes when the day ends. The journal counts requests filled (`j.requests`).

**Favours** (`favours`, a count) are spent on the same sheet, on things shown only while they make sense:

| For | Favours | Shown while |
| --- | --- | --- |
| Flower garland (4.4.9) | 3 | The wardrobe is open and it is not owned |
| Starry bow (4.4.9) | 3 | The wardrobe is open and it is not owned |
| A twin egg | 4 | There is room for an egg |
| A map piece | 2 | Fewer than 3 are held |
| A chime stone | 2 | Fewer than 8 are held |
| A starfruit | 1 | Always |

The two costumes come from nowhere else: the trader and the village stall never carry them, and the wardrobe's dimmed
card says "From the requests board, for 3 favours."

What's new (news version 45) tells of it, and How it works has a line on it. `test/requests.py` checks the opening,
the card, three requests that stay the same all day, giving berries, stardust and an egg, favours earned and spent,
the costumes, a new day and an older save.

### 4.4.14 The picnic basket

Added 28 November 2026, in `src/picnic.js`, so that berries have a use on quests. It opens with treats (the fifth
finished quest, see 4.4.3).

**Packing.** Where to? has "Picnic basket · 2 of 3" under Before you go, a folded row naming the packed berries; opened,
it shows three places, and under them each berry the pantry
holds beyond those already packed, with how many. A tap on a berry packs it; a tap on a packed berry takes it out.
Nothing leaves the pantry while packing. The basket stays packed the same way for the next quest (`basket`, up to three
berry kinds), and a packed berry the pantry no longer holds is shown faded and stays at home.

**Setting out.** As the party sets out, each packed berry the pantry holds leaves it and goes in the quest's basket
(`basket` on the quest, never saved). The bag at the top of the quest shows them after the tools, with how many; a tap
on one says how to use it.

**In the world.** A little's chip in the bar opens its sheet, which offers "Give it a Tideplum" for each kind of berry
in the basket: 2 sparks for the little's own kind's berry (either kind, for a twin), 1 for any other, never past the
most it can carry. A little full of sparks, or holding the moon plate, is offered nothing. The journal counts berries
eaten from the basket (`j.picnics`).

**Coming home.** Whatever is left goes back to the pantry, whether the quest was finished or left early, and the
results say so. Every world is still built and budgeted without the basket, so it only ever helps.

What's new (news version 46) tells of it, as does the treats unlock, and How it works has a line on it.
`test/picnic.py` checks packing, setting out, the bag, both kinds of berry, a full little, coming home and an older
save.

### 4.4.15 The hatchery

Added 28 November 2026, in `src/hatchery.js`, so that eggs and berries both have a use, and the player has a say in
which littles they raise. It opens with treats (the fifth finished quest, see 4.4.3).

**Eggs in Littles.** Littles lists the eggs in the nest under the littles: each with how warm it is and what it will
hatch, if that is known. An egg with no kinds of its own yet (not a friends' egg, and not one from Hide and seek or
Wanderlings) says "Choose what hatches with berries, or let it surprise you." and has a Choose tag. Tapping an egg in
the nest says to open Littles for this, while such an egg waits. Eggs in the burrow are chosen for once brought up.

**Choosing.** "Choose what hatches" shows the six kinds of little, each with how many of its berry the pantry holds.
One or two can be picked (a third replaces the first):

| Egg | One kind | Two kinds (a twin) |
| --- | --- | --- |
| A plain egg | 6 of that kind's berry | 6 of each |
| A twin egg | Not enough: it needs two | 3 of each |

The sheet says what it will hatch and what that takes, or that the pantry is short. "Set the berries" takes them, and
the egg keeps the kinds (`kinds`, and `chose` so it is drawn and named as chosen, not as a friends' egg) with a dot of
each kind's colour on it. It still has to be rubbed warm, and hatches exactly as a friends' egg does: that kind, or a
twin of both. A choice cannot be changed. The journal counts eggs chosen for (`j.chosen`).

What's new (news version 47) tells of it, and How it works has a line on it. `test/hatchery.py` checks the list, one
kind, two kinds, a twin egg, a short pantry, a friends' egg, hatching and an older save.

### 4.4.16 Big builds

Added 28 November 2026, in `src/builds.js`, so that stardust has something large to save for once the nest pieces are
built. It opens with the journey (the third finished quest, see 4.4.3). The journey's sheet lists three builds after
the nest pieces, under "Big builds", each bought once and each with a job of its own:

| Build | Stardust | What it does |
| --- | --- | --- |
| Mooring post | 400 | The trader's balloon ties up at it: the trader calls every day, not three days in five |
| Observatory | 600 | Each portal card in Where to? says whether its world hides a treasure vault or a secret door, or nothing |
| Lantern tower | 900 | Every little carries one extra spark in every world, said in a line as the party sets out |

A build that cannot be afforded says how much stardust there is, and its button is off. Building the mooring post on a
day the trader stayed away brings the trader that day. The observatory works out the portal's world exactly as setting
out would (`questWorld`, for the party, tools and quest count as they stand), so what it says is what the world holds;
it says nothing of a region's or a rare world. The tower's spark is added with the other bonus sparks. Each build is
drawn at the nest: the mooring post at the edge of the isle, the observatory and the tower on small far isles at the edges (4.3.12), the
observatory's window lit at night and the tower's lantern always. The journal's things list each one built.

Saved as `builds`, the ids bought. What's new (news version 48) tells of it, and How it works has a line on it.
`test/builds.py` checks the sheet, refusal, building once, the trader, the observatory against the world itself, the
tower's spark, drawing and an older save.

### 4.4.17 Trials

Added 29 November 2026, in `src/trials.js`, with the generator's part in `src/core.js`: the first thing in the game that
can be failed. The rule (agreed with the owner): failing a trial loses only that trial's prize, never the quest, never
stardust already carried, and never anything at home. A trial gives three tries, says after each what was right, and a
trial that is not worked out in three is sealed for that world only.

Trials open after the eighth finished quest (an unlock sheet, "Trials"). From then, an ordinary world (not a region's,
not a rare one, not the plain fallback) of a type with a trial has one in about a third of its worlds (`TRIAL_RATE`).
The trial is a stone arch set into a wall next to the planned route, like a treasure vault, so nothing on the way to the
portal depends on it. It is placed after the world is proven finishable and from numbers of its own
(`seed ^ 0x7c1a15`), so a world with a trial is the same world as without it, cell for cell, apart from the arch and
its clues. Each world type has its own trial (`TRIALS`).

**The rune lock (Stonesong).** The lock takes three runes, each one of the six littles' kinds, all different, in an
order. Three carved stones lie on bare floor the route reaches, each with one clue; walking onto one reads it (a
toast) and keeps it on the lock's sheet. Clues are of six sorts: "The second rune is Tide.", "Ember is in the lock, but
not first.", "Stone comes straight after Gale.", "Glow comes somewhere before Bloom.", "Ember and Tide are both in the
lock." and "Neither Gale nor Glow is in the lock." The three clues of every lock leave exactly one order of the 120
(`runeLock` keeps drawing until they do). Tapping the arch opens the lock: the tries left as dots, every try so far with
a mark on each rune (green: right place; gold ring: in the lock, wrong place; grey: not in it) and a key to the marks,
three slots (a rune tapped in a slot comes back out), the six runes to pick from, the clues found, and "Leave it for
now" and "Try this order". The lock can be tried before every clue is found.

**The potion pot (Emberfall).** Added 29 November 2026. The pot takes three berries from the pantry, repeats allowed,
that blend like paints (the average of each berry's colour, `POTION_RGB`) into the colour in the steam. The mix is chosen
when the pot is first opened, from numbers of its own (`seed ^ 0x9071e`), out of the berries the pantry holds then, so it
can always be made; with fewer than three berries the pot says so and nothing is tried. The sheet names one berry of the
mix by its smell ("It smells of Glowdrop."), shows the steam's colour, and lists warmth from warm to cool (Emberberry,
Glowdrop, Mossfig, then Cloudpuff and Pebblenut, then Tideplum, `POTION_WARM`). Each try shows its own colour and says
how many of its berries are right, counted as a handful so order does not matter, and whether it came out too warm, too
cool or right for warmth. A berry can be picked only as many times as the pantry holds it. Berries are used up only by
the right mix (the owner's choice); a wrong try or a sealed pot spends none. Every one of the 56 mixes has a colour of
its own, and a player told one berry can work out 121 of the 126 cases in three tries from what the tries say alone,
before the colour helps.

**Mirror light (Gloamglass).** Added 29 November 2026. A board six wide and five high: a lamp on the left edge shines
east, mirrors lean one way or the other ('/' or '\\') and turn the beam a quarter turn, rocks stop it, and it must
reach the crystal. The board is made from a beam path with three or four turns, so it can always be lit, with one or two
decoy mirrors and two to four rocks off the path; its mirrors are then turned at random, never already right
(`mirrorBoard`, made with the world). Tapping a mirror turns it, and turning is free; "Light it" is a try, and draws the
beam where it went, saying where it stopped (a rock, the edge, or a loop). A sealed board shows one way that works.

**Tide pools (Tidehollow).** Added 29 November 2026. Three pools of different sizes (from `POOL_SIZES`, such as 3, 5
and 8), the largest full. Tap a pool to pour from and a pool to pour into; a pour stops when the first is empty or the
other full. One pool must come to exactly the amount asked. The puzzle is made with the world (`poolsPuzzle`): the amount
takes three to seven pours at the fewest, and a try allows two moves more than that. A try ends when a pool holds the
amount (won), when its moves run out, or with "Start again" (only once a pour has been made); then the pools fill
afresh. After a try the sheet says the closest any pool came. A sealed puzzle says how few pours it takes.

**Stepping song (Cloudspire).** Added 29 November 2026. Four coloured pads. The wind plays a tune on them (each pad
lights and sounds its own note) and the player steps it back by tapping the pads. Round 1 is two notes and each round
adds the next note of the same tune, to six in round 5 (`stepTune`, made with the world; never one pad three times
running). The round plays by itself when the sheet opens and after each round; "Hear it again" plays it again, free. A
wrong step is a try, and the round starts over. Stepping all five rounds wins.

**Boulder push (Mossroot).** Added 29 November 2026. A board six wide and five high with walls, slick moss, three plates
and three mossy boulders, and the Glimmerkin. Tap a square to walk there, or a boulder beside the Glimmerkin to push it
one square away; a boulder pushed onto slick moss slides on until a wall, a boulder or the edge stops it (the Glimmerkin
never slides). The board is made from a number kept with the world, when the arch is first opened (`boulderBoard`), and
kept only if a search finds every plate pressed in five to fourteen pushes. One undo each try. A try ends with "Start
again" (once a push has been made), or by itself when a boulder is stuck with no way to finish and the undo is spent;
then the board is set out afresh. A sealed board says how few pushes it takes.

A won trial (a right order, mix, beam, pour, song or push) opens the arch: a trial badge and 15 stardust added to what
the quest carries home (`TRIAL_DUST`), and a rare seed waiting in the garden: a crossed flower of the trial's world
type's kind with another kind, chosen from numbers of the world's own (`trialSeed`). Winning ten trials in all brings
the trial cape, a neck costume for the wardrobe (`cape`, earned only, never sold). The sheet says what was won. A third wrong try seals it: the sheet shows the right order and says that nothing is lost and the
quest carries on. Tapping a won or sealed arch afterwards only says which it is. The arch glows violet while it can be
tried, gold when won and dark, crossed, when sealed; the carved stones glow until read.

The journal lists "Trials · N won of M tried · K of 6 kinds", with a badge for each trial and how many times it was won, and the trial cape with how many trials are still to win. Saved in the
quest only (the trial's state lives on its cell, `trial`: `id`, `tries`, `past`, `sel`, `found`, `done`, `sealed`, and
the lock's `ans` and `clues`; a carved stone's cell has `rune`, its clue's number), and at home as `j.trials`
(`tried`, `won`, `kinds`, `seeds`). What's new (news versions 49, 50 for the potion pot, 51 for mirror light and tide pools, 52 for the stepping song and boulder push, and 53 for the seeds and the cape) tells of it, and How it works has a line on it. `test/trials.test.js` checks 20,000 locks, 4,000 worlds, the potion pot's mixes, 5,000 mirror boards, 5,000 tide pools puzzles, 5,000 tunes and 300 boulder boards; `test/trials.py` plays every trial in the browser, with the seed and the cape.

### 4.4.18 Wild worlds

Added 29 November 2026, in `src/wild.js`, with the generator's part in `src/core.js`: a world bigger than the screen.
From the journey's third region (`WILD_REGION`, the owner's choice), one of the three portals on offer is a wild world,
never the one of the region's own world type (`rollPortals`). A wild world is nine tiles across and thirteen down
(`SIZES.wild`, labelled "Wild world"), needs four star shards, and is made by `genWorld` like any other world, so it is
proven finishable the same way; `test/gen.test.js` makes 1,500 of them.

The tiles keep the size a realm's would have (about seven across and nine down on screen) and the view follows the
Glimmerkin, easing across and down as it walks (`wildLayout`, `wildFrame`). Taps land on the tile under the finger
wherever the view is. A small map shows the whole world: walls, floor, what still blocks the way, the portal (brighter
once it is awake), the rest spot, the Glimmerkin and a gold box for the part on screen; in a world where only what has
been seen shows (Gloamglass dark), the map shows only that. The map sits in the top panel, at its right under the sound
button and beside the hints, six pixels a tile (`#q-map`, `wildHud`, `wildMapDraw`); the panel's lines leave room for
it and the panel grows to hold it, so the play area, which starts below the panel, never has the map over a tile and a
tap on any tile reaches it. If the panel changes height during the quest, the play area follows (1 December 2026, at
the owner's request: on a phone the map used to sit over the top right tiles and catch taps meant for them). A soft chevron pulses at each edge of the view with more world beyond it.

Each wild world has a rest spot: a small fire on bare floor the route reaches, at least four steps from the start,
placed after the world is proven finishable and from numbers of its own (`seed ^ 0x4e570`). Walking onto it once gives
every little that is below its sparks one spark back, and the fire goes low (`restStep`). While every little is full it
says so and waits. Saved in the quest only (`rest` on its cell and on the world; `rested` on the quest). What's new
(news version 54) tells of it, and How it works has a line on it. `test/wild.py` checks the portals, the size, the view
following, the map, the rest spot and finishing a wild world in the browser.

The mockup's "more of the world this way" chip is drawn as the edge chevrons instead.

### 4.4.19 Things that move

Added 29 November 2026, in `src/movers.js`, with the generator's part in `src/core.js` (`moversFor`). They open after the
tenth finished quest (an unlock sheet, "Things that move"), in every world but a rare one and the plain fallback. Each is
placed after the world is proven finishable, from numbers of its own (`seed ^ 0x3a7d2e`), so a world with them is the
same world as without them, cell for cell, apart from the moving things themselves. A wild world has them more often
(`MOVER_RATE`, `MOVER_WILD`).

**A wandering gloom.** One of the world's own glooms off the way (never one the route needs, a boss or a giant) whose
corridor runs straight for three to five quiet tiles walks that beat back and forth, a step about every second
(`walk` on the gloom: `beat`, `i`, `dir`). It may pass over a loose find for a moment, never a kept one. It never steps
onto the Glimmerkin or the tile it is stepping onto; it turns instead. It stands still while a sheet is open, a little is
busy or the quest is over, so a gloom that was tapped is still there. Faint footprints show its beat. A walk that meets
it stops and says so; it is chased off by a little as any gloom is.

**A rolling boulder.** One quiet step of the way to the portal (two in a wild world), with plain walls either side, gets
a hole in each wall (`hole`, and `rollers` on the world: `a`, `k`, `b`). A boulder rolls out of one hole, across the
step and into the other, rests, and rolls back. It never rolls while the Glimmerkin stands on the step or is stepping
onto it, so it can never trap anyone; a walk that reaches the step while it is rolling waits a moment for it to pass.

**A lost little.** On a quiet tile the plan reaches, in a dead end where there is one, but never in a journey errand's
world (which has its own lost little), a lost little waits (an item, `lost`, with its kind and look). Walking onto it
(it cannot be fetched) makes it follow the Glimmerkin like an errand's lost little; through the portal it goes home and
brings 10 stardust (`LOST_DUST`), said on the quest's last sheet.

The first of each is explained once by a toast (`j.moveTold`); `j.lostHome` counts lost littles brought home. The
mockup's "Walks 3 steps and back" label is drawn as footprints instead. What's new (news version 55) tells of it, and
How it works has a line on it. `test/movers.test.js` checks 6,000 worlds with and without them; `test/movers.py` checks
the unlock, the gloom's beat and its manners, the boulder waiting and letting walks pass, and a lost little brought home.

### 4.4.20 Two ways out

Added 29 November 2026, in `src/twoways.js`, with the generator's part in `src/core.js` (`quickWay`). It opens after the
twelfth finished quest (an unlock sheet, "Two ways out"). About a third of the vales, realms and wild worlds
(`TWO_WAYS_RATE`; never a nook, a rare world or the plain fallback) whose far portal is at least eight steps along the
planned route from the start (`TWO_WAYS_FAR`) get a second, quick portal: on a quiet tile the plan reaches, at most a
third of the way there. It is placed after the world is proven finishable, from numbers of its own (`seed ^ 0x2a7e5`),
so the world is otherwise the same (`quick` on the cell and on the world).

The quick portal is drawn smaller and in another colour, and shows on a wild world's map. Both portals wake with the
star shards. Stepping onto the quick one while it sleeps says so once; awake, it takes the party home like the far one.
Going home by the far portal of a world with two ways out pays the bright finish twice over, and the quest's last sheet
says so. The first such world says so in a toast (`j.twoTold`).

The mockup's labels on the two portals are the toast and the different look instead. What's new (news version 56)
tells of it, and How it works has a line on it. `test/twoways.test.js` checks 5,000 worlds with and without it;
`test/twoways.py` checks the unlock, the quick portal asleep and awake, and both bright finishes.

### 4.4.21 Weather

Added 29 November 2026, in `src/weather.js`, with the generator's part in `src/core.js` (`weatherFor`). It opens after
the fourteenth finished quest (an unlock sheet, "Weather"). Just under half the worlds (`WEATHER_RATE`; never a rare
world or the plain fallback) get weather for the visit, rolled from numbers of their own (`seed ^ 0x3e47e5`) after the
world is proven finishable: rain, fog or wind (`weather` on the world). Wind keeps out of Mossroot and Cloudspire, which
have slides and gusts of their own, and fog out of Gloamglass, which is dark already. The weather is named beside the
world's rule at the top ("Slick moss · Rain"), and the rule's sheet (or a sheet of its own, when there is no rule)
tells of it. The first visit in each weather says so in a toast (`j.weatherTold`). A broken bridge or a swamp (4.4.31) is named beside it.

**Rain.** Streaks of rain over the play area. A rain world has a dry hollow (`hollow`): a bare wall tile between two
floor tiles the plan already reaches, never beside slick moss. Eight seconds after arriving (held while a sheet is
open or anything is busy) it fills into a path, drawn as a puddle, and says so. It only ever adds a shortcut: the
portal and everything the plan reached stay reached.

**Fog.** Only a few steps around the Glimmerkin can be seen; beyond, a light grey fog. The world is the same underneath.

**Wind.** Streaks blowing one way (`windDir`). Every nine to fourteen seconds, while nothing else is happening, a gust
pushes the Glimmerkin one step that way, but only onto a quiet floor tile (nothing on it, no portal, no rule's tile, no
boulder), so it never collects, triggers or blocks anything; the first gust of a visit says so.

The mockup's labels are the chip and the toasts instead. What's new (news version 57) tells of it, and How it works has
a line on it. `test/weather.test.js` checks 5,000 worlds with and without weather and every hollow; `test/weather.py`
checks the unlock, the chip and sheet, the rain's path, the fog and a gust.

### 4.4.22 Village builds

Added 29 November 2026, in `src/vbuilds.js`. Glimmer village's bar has a "Builds" button: a sheet of four builds,
each bought once with stardust (refused while there is not enough), and each then drawn along the back of the village
with its name, and used by tapping it there (`VBUILDS`):

| Build | Stardust | Its job |
| --- | --- | --- |
| The well | 100 | Once a local day, a cool drink: Rest goes up by 30 |
| The bakery | 150 | Sells a treat from any cooking pot recipe you know (4.3.4) for 20 stardust; it goes with the pot's treats |
| The workshop | 180 | Once a week, makes a tool: a lantern, a key, a scare-bell and a seed, in turn |
| The bandstand | 200 | Once a local day, the littles play a tune: Joy fills to the top |

A build already used today (or this week, for the workshop) says when it can be used again. Saved in `village`:
`builds` (the ids bought), `used` (`well` and `band`, the local day; `shop`, the week) and `made` (tools the workshop
has made). What's new (news version 59) tells of it, and How it works has a line on it. `test/vbuilds.py` checks the
sheet, buying and refusing, drawing, each build's job and its day or week, and an older save.

### 4.4.23 Rain showers

Added 29 November 2026, in `src/showers.js`. Every few hours a rain shower falls on the garden: one in each three hours
(`SHOWER_GAP`), at a time of its own within them taken from the nest's garden seed and the clock alone, so the same for
everyone with that nest. It rains for 6 minutes (`SHOWER_LEN`), then a rainbow stands for 15 (`RAINBOW_LEN`).

- **Watering.** A shower tends every bed waiting to be tended, in every quarter, whether anyone is in the garden or not,
  as a little of the right kind would: the flower can still open glimmering. A bed is tended by whichever comes first,
  the shower after it began to wait or its own kind of little after an hour (4.4.7). Coming back to the garden says so
  ("A rain shower watered 2 flowers while you were away").
- **Rain on screen.** Rain streaks across the garden, a little darker, and the littles hop about in it. A toast says
  when it starts; the first one explains showers.
- **The rainbow.** When the rain stops a rainbow arcs over the garden, its foot on the way in to a hidden place of
  this quarter not found yet, marked with a star and "The rainbow ends here". The garden map shows the star too, and
  says so. Once every hidden place is found, the rainbow ends over none.
- **The first shower.** Saved in `garden.rainFrom`: an hour after the garden first hears of showers, so nothing is
  watered at once on the update. `garden.rainTold` marks the first shower explained.

What's new (news version 60) tells of it, and How it works has a line in the garden's. `test/showers.py` checks the
first hour, the spacing, watering and a little coming first, while away, rain and dancing, the rainbow and the map.

### 4.4.24 The Saturday fair

Added 29 November 2026, in `src/fair.js`. On Saturdays, and through Sunday, Glimmer village has a fair: bunting along
the hill, a striped tent at the back between the builds labelled "Saturday fair", a Fair button in the bar, and a
toast on walking in while there is still an entry to make. Tapping the tent or Fair opens the fair's sheet.

- **One contest a weekend,** in turn by the week (`FAIR_CONTESTS`): the best-dressed Glimmerkin, then the little-games
  contest, then the flower show (4.4.25).
- **The best-dressed Glimmerkin.** The Glimmerkin is entered as it is dressed (the sheet offers the wardrobe first).
  Each thing worn counts 1, or 2 if it is a costume of the season now, and 1 more for something on the head, at the
  neck and on the face, out of 5. Littles do not dress up (4.4.9), so this contest is the Glimmerkin's, not a little's.
- **The little-games contest.** Choose a little with a game of its own (4.3.3); the village closes and it plays. A
  score at or beyond a quarter past the goal counts in full. Leaving before playing enters nothing. It is played for
  the fair, not as the daily ask, so it pays only the fair's prize.
- **The judging.** Three villagers enter too, named after the elders and then made up, each with an entry rolled from
  the weekend alone. In a best-dressed weekend, up to three neighbours' Glimmerkins (4.4.29) take the made-up
  villagers' places first, scored by what they wear now. The place is one more than the entries better than yours. Every entry gets a rosette: red for
  first (30 stardust), blue for second (20), yellow for third (15) and green for taking part (10).
- **One entry a weekend.** After it, the sheet shows the place and the next weekend's contest. A row of rosettes won
  shows on the fair's sheets.

Saved as `fair`: `key` (the weekend's Saturday as a local day), `place` (0 until entered, then 1 to 4) and `ros`
(rosettes won, by place); `j.fairs` counts entries. What's new (news version 61) tells of it, and How it works has a
line on it. `test/fair.py` checks a weekday, Saturday and Sunday, both contests, the scores and places, one entry a
weekend, and an older save.

### 4.4.25 The flower show

Added 29 November 2026, in `src/fair.js`. Every third weekend the Saturday fair's contest is the flower show. Its sheet
names the theme, one a show in turn (`SHOW_THEMES`): something warm (a flower of a warm hue: Emberflare, Fernstar,
Lanternlily and the crosses that take their look), something cool, a cross of two kinds, all that glimmers, and lilies
by lantern light. Below three empty places it shows every bloom in the garden, in every quarter; tapping one puts it
in a place or takes it out, three at most. "Enter these" enters them. The blooms stay where they grow.

Each bloom scores 1 if it fits the theme and 0.3 if not, a quarter more if it glimmers, and three different flowers a
quarter more, out of 4. The judging, the rosettes and one entry a weekend are the fair's (4.4.24). With nothing in
bloom the sheet says to grow a flower first. `j.shown` counts shows entered. What's new (news version 62) tells of it.
`test/show.py` checks the rotation into the show, the themes, choosing and unchoosing, the score, entering, and a
garden with nothing in bloom.

### 4.4.26 The pond

Added 29 November 2026, in `src/pond.js`. Two things happen at the garden's pond:

- **Diving.** When a Tide little jumps in (walking up to the pond, 4.4.7), once a local day it dives instead ("…dives
  to the bottom of the pond"), with the label "Diving for treasure" over the water, and a couple of seconds later comes
  up with something that sank: two berries of one kind, 8 or, more rarely, 15 stardust, or a seed. What it finds is
  rolled from the local day and the nest's garden seed, the same for everyone with that nest that day. After that the
  pond "has given up its treasure for today". Without a Tide little the Glimmerkin dips a toe in, as before.
- **The frog family.** The first time the Glimmerkin walks within three tiles of a pond, frog spawn is laid there and
  a toast says to come back over the next few days. Spawn lasts two days and tadpoles wriggle for two more; then there
  is one frog, and one more every three days, up to five (`POND`). The frogs take turns hopping from the pond to sit by
  the beds and back. Near the pond a label says "Frog spawn", "Tadpoles" or "The frog family: 3".

Saved in `garden`: `dive` (the local day of the last dive) and `frogs` (`q`, the quarter of its pond, and `from`, the
local day the spawn was laid); `j.dives` counts dives. What's new (news version 65) tells of it, and How it works has
a line in the garden's. `test/pond.py` checks the spawn, the family over the days, the dive and its find, once a day,
and no dive without a Tide little.

### 4.4.27 Evenings at the fire

Added 29 November 2026, in `src/evening.js`. From five in the evening until ten (`EVE`), Glimmer village gathers at the
fire to sing. Walking in then says so (after the gardener's line and the fair's), and the hint reads "It is evening.
Tap a beat on open ground and the village sings along."

- **A beat.** A tap on open ground, away from every elder, build, stall, board, tent and the fire, is a beat: a ring
  spreads from it, a note of the village tune sounds, the elders and the grown-up littles at the fire lift on the beat,
  and a note floats up from each elder and from the fire. Outside the evening such a tap does nothing, as before.
- **A song.** When the taps stop for 1.6 seconds, the song ends. Eight taps or more in a steady beat (every gap within
  35% of the middle one, between 0.12 and 1.5 seconds) make a proper song: the first each local day lifts the
  Glimmerkin's Joy by 10 ("The whole village sings with you, right in time"); later ones that evening only sing.
  Three to seven taps, or an unsteady beat, sing along with a line about keeping a steady beat for eight taps.

Saved in `village` as `sang` (the local day of the last proper song); `j.songs` counts songs. What's new (news version
66) tells of it, and How it works has a line on it. `test/evening.py` checks the afternoon, the evening's toast and
hint, an unsteady beat, a proper song through real taps, its Joy once an evening, and the rule for a steady beat.

### 4.4.28 The glooms' cottage

Added 29 November 2026, in `src/gcottage.js`. Once the last chapter of the story of the glooms has been told (4.4.11),
and at least one gloom has been calmed, the calmed glooms move into a cottage of their own at the front left of Glimmer
village: a small lilac cottage labelled "The glooms' cottage", with up to three calmed glooms outside, the kinds most
lately calmed, each softly glowing. Walking into the village the first time after says so, once.

- **A tap on a gloom** says what it is and where the most recent of its kind was met ("A calmed Cinder Gloom, met in
  Stonesong").
- **A tap on the cottage** opens a sheet with how many glooms have been calmed in all and every kind living there, most
  lately calmed first, each with where it was met.

Saved in `village` as `gloomsTold` (the move has been told). What's new (news version 67) tells of it, and How it works
has a line on it. `test/gcottage.py` checks the cottage before and after the last chapter, with no gloom calmed, the
three outside, the one-time line, both taps and an older village.

### 4.4.29 Neighbours

Players who know each other can be neighbours (`src/neighbours.js` in the game, `server/src/routes/neighbours.ts` on
the server). Decided 2 December 2026, lifting the earlier non-goal on gifting: neighbours visit and send gifts, but
there is still no chat, no trading and no leaderboard.

- **Only with an account, on the hosted site.** Neighbours are in the journal (a Neighbours button, hosted site only).
  A guest sees why they need an account; the game in Claude or from a file has no button.
- **A code.** Each account has a neighbour code of eight letters and numbers, shown as two fours ("KM7Q-3XPA"), with
  no 0, O, 1 or I. Typing someone's code in, in any case and with or without spaces or the dash, asks to be their
  neighbour. They see "Asking to be neighbours" with Say yes and No thanks; until they say yes the asker sees "Waiting
  for a yes" and can take it back. Two players who have both said yes are neighbours. A player has at most 24
  (asks they have made count). Removing a neighbour, saying no, or taking an ask back ends it both ways.
- **Giving the code.** Under the code, "Share my code" opens the phone's own share sheet (messages, WhatsApp, email
  and so on) with a short invitation: the code, the address of `/play`, and where to type it in. It shows only where
  the browser can share (phones, the home screen app, the Google Play app, most computers). "Copy my code" is always
  there and puts the bare code on the clipboard; where neither works, the code itself can be pressed and selected by
  hand. If the share sheet fails to open, the code is copied instead. Added 3 December 2026.
- **A new code.** "New code" beside the share buttons says what happens, then gives the player a new code. The old
  one stops working at once, so a code that went further than it should can be shut off; neighbours stay neighbours.
- **No thanks means no.** Saying no thanks to an ask stops that player asking again ("That player said no thanks, so
  you cannot ask again"), until the player who said no asks them. Removing a neighbour does not stop them asking
  again; a new code does. Both added 3 December 2026.
- **What a neighbour sees.** Their username and their creature's name and form, only once both have said yes. An ask
  shows only the asker's username, to a player who gave out their code. Nothing else.
- **Visiting.** Visit draws the neighbour's nest as a picture, the way the album draws a kept picture (4.3.1): the sky
  at this hour, their Glimmerkin as it looks now and up to eight littles in the nest, with rare forms and grown-up
  paths. The server builds what it sends from their save and sends only what drawing needs (`nestPicture`), never
  the pantry, stardust or anything else. The journal counts `j.visits`.
- **Gifts.** One gift a day to each neighbour, taken from what the player has once the server takes it. A day is a
  day on the server's clock (UTC). Gifts wait on the server until the neighbour opens them: "Gifts from your
  neighbours" names who sent each, and Open opens them all. Opening a gift sends the sender a thank-you by itself.
  The journal counts `j.sent` and `j.got`.
- **Gifts worth sending** (3 December 2026). "Send a gift" opens "A gift for …" with four tabs: Berries (from the
  pantry), Seeds (the garden's seeds, once it is open), Spares (tools and charms beyond one of each, as the trader
  takes them; one of each is always kept) and Pictures (a copy of a picture from the journal: the sender keeps
  theirs). A tab with nothing in it says why and where such things come from. Items are `<berry>`, `seed:<kind>`,
  `tool:<id>`, `charm:<id>` and `pic`; a picture travels as the data to draw it (`at`, `h`, `s`, `z`, the
  Glimmerkin and up to eight littles, as `nestPicture` keeps them), never the rest of a save, and lands in the
  receiver's journal with `from`, which its sheet shows as "Sent by …". A seed goes to the seed tray, a berry to the
  pantry, a tool or charm with the rest.
- **Gifts that fill requests.** Each time the game checks in, opens gifts or fills a request, it tells the server
  what today's requests board (4.4.26) still asks for that a neighbour could give: a berry, seeds, a tool or a charm,
  three at most and only if the board was already pinned up today. The picker names that for the neighbour ("…'s
  requests board asks for a Fernstar seed and a moon key today") and marks matching items "Helps their board".
  Opening a gift that matches an open request fills that request outright, whatever number it asked for, with its
  favours ("bobadger's tideplum was just what Wren asked for. A favour for you."); the journal counts `j.filled`.
  Anything else goes where such things go. Yesterday's asks are never shown.
- **Neighbour hearts** (3 December 2026). Hearts grow from days spent together: each UTC day on which either of a pair
  did anything for the other (a visit, a mark, a gift, a thank-you, a fair place, a sleepover said yes to) counts once,
  the same both ways. 1, 3, 10 and 25 days make one to four hearts: New, Good, Great and Best neighbours ("Just met"
  before the first). Each neighbour's row, and the visit sheet, show the hearts and the days to the next level.
  Sleepovers open at two hearts: below that the row shows "Sleepovers at 2 hearts", greyed out, and the server
  refuses with `not_close`. Tapping it says why in a toast ("Sleepovers open at 2 hearts. 1 more day of visits or
  gifts with bobadger gets you there.") and opens nothing (4 December 2026; it had done nothing at all). Going up a level from two is told once in a toast; hearts first seen are kept quietly. At four, the
  player is given the neighbour's neckerchief (neck, red with white spots and a heart at the knot), so best
  neighbours wear a matching one. `nbh` keeps the hearts last told for each neighbour. A server from before hearts
  sends none, and then nothing is shown or shut.
- **Leaving a mark.** Your Glimmerkin comes along on a visit, drawn beside theirs. Under the picture, "Leave something
  by the door" offers four marks: a wave, a heart, a flower or a sparkle. One a day to each neighbour (UTC day, like
  gifts); once left, the four wait until tomorrow and the sheet says which was left. There are no words, and a
  thank-you cannot be sent by hand. The journal counts `j.marks`.
- **While you were away.** When the game starts signed in, and again on coming back to it after 15 minutes or more,
  marks and thank-yous left since the player last looked, and gifts waiting, open "While you were away": each mark
  with the neighbour's creature, what they left and when, and Wave back, which is that day's mark for them. Gifts
  waiting are a row that opens them. Shown is seen: the server marks them seen when the sheet opens. Marks from a
  player who is no longer a neighbour are not shown. With nothing to show, asks waiting get a toast. The Neighbours
  sheet has a row for marks still waiting. Added 3 December 2026.
- **At the fair.** In a best-dressed weekend of the Saturday fair (4.4.24), up to three neighbours' Glimmerkins, by
  username, are entered in place of made-up villagers (the elders keep their places), each scored by what it wears
  now. The sheet shows them as cards ("Neighbour"), with the villagers left named under them. On entering, each
  neighbour entered is told the place their Glimmerkin came in this player's fair: a `fair` mark, once a day per
  pair, shown in While you were away with its rosette ("Juniper came second at annfox's fair"). It is not the day's
  mark and has no Wave back.
- **Dropping by.** Now and then one neighbour's Glimmerkin comes over to the nest and stays for two hours, sitting on
  the left of the isle (the elder sits on the right). Each two hours is rolled from the time and the nest's
  creature, with a 2 in 5 chance (`DROP`), from neighbours both ways with a nest saved; nobody comes while the
  Glimmerkin sleeps. Tapping it opens "Tuft has come over", with Leave a wave (the day's mark) and Visit back.
- **What the sheet knows.** The Neighbours list carries each neighbour's creature as `nestPicture` sends it (`pet`),
  only once both have said yes, so the fair and dropping by can draw it. Both added 3 December 2026.
- **Sleepovers.** One little at a time can stay a night with a neighbour. Sleepover on a neighbour's row (Neighbours
  sheet) chooses the little; the nest must keep at least one. The ask goes to the neighbour, in While you were away
  and on their Neighbours sheet ("annfox asks if Fino can stay the night", Say yes or No thanks), and lasts a day;
  the asker can take it back. The little stays at home until the yes. Then it leaves the nest and any party, kept in
  `S.sleep` like a little on an adventure, and comes home at 8 the next morning in the asker's own time (at least
  eight hours away; the server works it out from the browser's time offset). Home, it brings a picture into the
  journal (`S.pics`): it with the neighbour's Glimmerkin and one of their littles, chosen when they said yes, whom it
  "got to know"; the little remembers up to six of these (`l.met`, "Friends next door" on its sheet). The host sees
  the guest on a cloud over their isle (two at most), and tapping it says whose it is and when it goes home; it
  needs nothing. Removing each other ends a sleepover and sends the little home at once, with no picture. The
  journal counts `j.sleeps`. Added 3 December 2026.
  Finding the ask (5 December 2026): the asker's card says where it is answered ("bobadger sees your ask when they
  open the game, and under Neighbours in their journal"). Neighbours opened from the journal shows what it has at
  once, then asks the server again and redraws if anything changed. While the game stays open it looks again every
  four minutes (`nbLook`), quietly, so a yes reaches the asker and an ask reaches the neighbour without reopening the
  game; a new ask is told once by a toast at the nest ("bobadger asks if Fino can stay the night. Open the journal,
  then Neighbours, to say yes."), and also when the game opens somewhere While you were away cannot be shown. The
  Neighbours sheet is not redrawn while something is typed into its code box.
- **A shut button says why.** A Neighbours button that cannot be used yet is greyed out (`.btn.locked`, made by
  `lockedAttrs` in `src/game.js`) but still answers a tap with a toast saying why, instead of doing nothing: the
  sleepover below two hearts, "Gift sent today" ("You sent bobadger a gift today. Send another tomorrow.") on a
  neighbour's row and on a visit, and "Left something today" when a neighbour drops by ("You left something for
  bobadger today. Leave another tomorrow."). Added 4 December 2026.
- **Every refusal says what to do**: a code that cannot be one, nobody with that code, one's own code, said no
  thanks before, 24 already, not neighbours yet, already sent today, no connection.

What's new (73, hosted only) tells of it. `server/test/neighbours.test.js` checks codes, asking, saying yes, what a
visit carries, gifts once a day, removing, the limit, an account removed, a new code, no thanks, marks and fair places, sleepovers, seeds, spares, pictures and what a board asks for, and hearts. `test/nbabout.py` checks the fair and dropping by, `test/sleepover.py` sleepovers, `test/nbgifts.py` gifts worth sending, and `test/nbhearts.py` hearts. `test/neighbours.py` drives the game
against a stand-in for the server.

### 4.4.30 Shaped worlds

Added 5 December 2026 (the owner's idea: keep the quest as it is, but make the maps more interesting with shapes other
than a rectangle). A shaped world is an ordinary world in every way but its outline: the same maze, blockers, glooms,
rule, finds, errands, vaults, trials, weather and things that move, grown inside a shape. It is an addition: plain
nooks, vales and realms are still built exactly as before, tile for tile, and `test/gen.test.js` gives the same counts
for them as it did.

| Shape | Tiles | Rooms | Star shards | Goes by | What it does to a quest |
| --- | --- | --- | --- | --- | --- |
| Round | 9 by 9, corners cut away | 21 | 3 | Realm | No corners, and several ways round the middle |
| Ring | 9 by 9, round, with a lake in the middle | 20 | 3 | Realm | Two ways round the lake to anywhere |
| Hourglass | 9 by 9, narrowing to one tile in the middle | 17 | 3 | Vale | Two halves joined by one narrow neck that everything passes through |
| Diamond | 9 by 9, one room at each point | 13 | 2 | Nook | Small, and widest across the middle |
| Peak | 9 wide and 11 tall, one tile at the top | 18 | 3 | Vale | The start is at the wide foot and the portal is usually near the top |

"Goes by" is the plain size whose counts the shape uses wherever a count depends on size (song stones, wind pads,
shortcuts, sandy flats, lamps, and whether a quick portal may appear).

**When.** Shaped worlds open after the ninth finished quest (an unlock sheet, "Shaped worlds"; What's new, news version
87, tells players who are already past it). From then, each of the three portals on offer that is not a wild world
(4.4.18) has a shape about half the time (`SHAPE_RATE`), any of the five with equal chance. The shape is rolled from
numbers of the portal's own (`rollShape`: the portal's seed `^ 0x5ba9e5`), so nothing else about the portals changes, and
it is kept on the portal in the save (`portals.list[].shape`). A portal rolled before shaped worlds has none and opens as
the plain world it always was. Rare portals, a region's heart, locked worlds, wild worlds and today's world are never
shaped. A shaped world counts towards the journey and carries a journey errand like any other. The portal's card and the top of the quest name the shape in place of the size ("Tidehollow · Round world").

**How it is built.** `SHAPES` in `src/core.js` gives each shape its width, height, star shards and a rule saying which
tiles are inside (`in`). `tryGen` takes the shape as `opts.shape`. Tiles outside the outline are open air: walls marked
`out`, which nothing is ever set in (no vault, puzzle, keepsake place, trial arch, boulder hole, thicket or islet) and
nothing is drawn on. Rooms are the even tiles inside the outline, the maze grows only between rooms inside it, the start
is in the lowest row the shape has, and every count that used to run over the whole lattice runs over the rooms the maze
reached. Each outline keeps every room joined to a neighbour, so no room is left out. When no shaped world can be built
for a party, the plain fallback world is used, as for any world.

**How it looks.** A shaped world fits the screen without scrolling (tiles of about 41 points on a phone 390 wide). It
stands by itself on the world type's backdrop: a soft dark plate follows its outline, and none of the faded scenery that
surrounds a plain world is drawn. A ring's lake is drawn in its middle. A tap in the open air does nothing.

**Checks.** `test/gen.test.js` builds 3,000 shaped worlds after its other worlds, with every other option in play, and
for each checks the outline tile by tile, that nothing is set in the open air, that every room inside is part of the
maze, and that the start and the portal are inside, then plays it through like any world. Fewer than one in twenty may fall back to a plain world. `test/shapes.py` checks, in a browser,
the unlock at nine, the share of portals shaped, the card, each shape drawn, a tap in the open air, a shaped world
finished through its portal, and an older save.

### 4.4.31 Crossings: the broken bridge and the swamp

Added 5 December 2026 (the owner's idea: more challenges inside a quest, such as navigating a swamp or a broken
bridge). Both are additions rolled by the generator on top of an ordinary world. They are placed last of all, after the
world is proven finishable, from numbers of their own (the world's seed `^ 0x6b1d9e`), so a world with a crossing is
the same world as without it, tile for tile, apart from the bridge's own tile, its planks and the swamp's marks. The
same sparks finish it. A world can have one, both or neither.

**When.** Crossings open after the eleventh finished quest (an unlock sheet, "Bridges and swamps"; What's new, news
version 88). From then every ordinary, shaped (4.4.30) or wild (4.4.18) world asks for them (`opts.crossings`). The
generator rolls a bridge 4 times in 10 and a swamp 6 times in 10 (`CROSS_RATE`), and places each only where the world
has room, so about one world in eight ends up with a bridge, one in six with a swamp, and a little over one in four
with either. Small worlds have them least often and wild worlds most. Rare worlds, locked worlds and a journey's
worlds never have a crossing.

**The broken bridge.** One bare step of the way to the portal becomes a bridge with its planks missing (a tile of type
`bridge`, `world.bridge`). It is only placed where it is the only way on: with that step shut and everything else in
the world cleared, opened, burnt and filled, the portal cannot be reached. It is never beside slick moss, on a wandering
gloom's beat or a rolling boulder's step. Its planks (one in a nook or a diamond, two in other worlds, three in a wild
world; `world.planks`) lie on quiet, empty tiles the planned route reaches without crossing the bridge, at least two
steps from the start. The Glimmerkin picks a plank up by walking over it, or a little fetches it. The top of the quest
counts them ("Planks 1 of 2"). A tap on the bridge before then says how many are still to find. Once every plank is
found, a tap on the bridge mends it for the rest of the visit ("Bridge mended") and the Glimmerkin walks across.
`planSolve` mends the bridge as soon as every plank is in reach, which is how the checks prove the world.

**The swamp.** A patch of the world, 5 by 5, 5 by 3 or 3 by 5 tiles (3 by 3 when nothing bigger fits; `world.swamp`,
each tile marked `bog`), is drawn as murky water with reeds, the same on every tile. Under it the world is unchanged:
the patch's bare floor is firm ground and its plain walls are deep water, which is only what they already were. A
find, a blocker or a gloom may stand in a swamp in plain sight, on a tussock; anything else (a gate, a plate, a wind
pad, a portal, a boulder's hole, a vault and so on) keeps the swamp away. A swamp has at least three hidden tiles of
firm ground the plan reaches and at least one on the way to the portal. Worlds with slick moss (Mossroot) and the
dark (Gloamglass) have none.

In play, a hidden tile cannot be walked on or through until it is tested. A tap on a hidden tile next to the
Glimmerkin tests it: firm ground shows as a tussock and the Glimmerkin steps onto it; deep water shows darker and
stays shut. Testing costs nothing: no sparks, no time, nothing lost. A tap on a hidden tile further off says to stand
next to it first. There are two tells: deep water sends up a few bubbles every few seconds, and a Tide little in the
party tells the tiles beside the Glimmerkin as it walks, with no test. Wind (4.4.21) never pushes the Glimmerkin
into a swamp.

**Told.** Each is named beside the world's rule and weather at the top of the quest, explained in the rule's sheet
(or in a sheet of its own in a world with no rule), and told in a toast on the first visit (`j.crossTold`).

**Differs from the mockup the owner saw.** The swamp mockup said "wade two steps, then you need a tussock; a Bloom
little grows one". The swamp built is the one above: feel your way across by testing tiles. It was built this way so
that a swamp never costs sparks and never changes whether a world can be finished.

**Checks.** `test/crossings.test.js` builds 6,000 worlds with and without crossings, with every other option in play,
and checks that the two are the same apart from the crossing; that the plan still reaches everything it did; that the
bridge is a bare step and the only way on, with every plank on the near side; that nothing but a find, a blocker or a
gloom stands in a swamp; and that testing a swamp one tile at a time from beside it reaches all the ground the world
has. `test/crossings.py` checks, in a browser, the unlock at eleven, how often each comes up, a bridge shut, its planks
found and counted, mended by a tap and crossed, a swamp's far, deep and firm tiles, the Tide little, and an older save.

### 4.4.32 Great worlds

Added 5 December 2026 (the owner's idea: more larger maps). A great world is the biggest world there is: fifteen
tiles across and nineteen down, with 42 to 58 rooms (a wild world has 35, a realm 20). It is an addition: every other
world is built exactly as before.

**Its outline.** No two great worlds have the same outline. `greatShape` in `src/core.js` makes one from the world's
seed (`^ 0x67ea7`): two shapes, one low and one high, and nearly always a third in the middle off to one side.
Each is a round, a diamond or a block, about five rooms across. An outline with fewer than 42 rooms or more than 58
is rolled again. They are joined, each to the next, by a causeway one
room wide that runs up or down and then across. The outline is worked out in rooms, so every room is joined to the
rest: a tile between two rooms of the outline belongs to it, and so does a corner with all four rooms round it.
Everything else is open air, as in a shaped world (4.4.30): walls marked `out` that nothing is set in or drawn on.

**What is in it.** Everything a wild world (4.4.18) has: the generator builds it as a wild world grown inside the
outline (`opts.shape: 'great'` with the wild size, so `world.size` is `wild` and `world.shape` is `great`). It goes by a
wild world's counts and odds: things that move come up more often, a broken bridge (4.4.31) has three planks, and there
is always a fire to rest by. It asks for five star shards. The start is in the lowest row of the outline. Narrow
causeways make a broken bridge more likely here than anywhere: about four great worlds in ten have one.

**When.** Great worlds open after the thirteenth finished quest (an unlock sheet, "Great worlds"; What's new, news
version 89). From then, each of the three portals on offer that is not a wild world has 15 chances in 100 of leading to
one (`GREAT_RATE`, rolled from the portal's own seed `^ 0x9ea7b1` by `rollGreat`), and at most one portal on an offer
does, so about four offers in ten have a great world on them. It is kept on the portal in the save as
`portals.list[].size: 'great'`. A great world has no other shape. Rare portals, a region's heart, locked worlds and
today's world are never great. A great world counts towards the journey and carries a journey errand like any other.
The portal's card and the top of the quest say "Great world".

**How it looks.** As a wild world: tiles the size a realm's would be, seven across and nine down on screen, with the
view following the Glimmerkin, here across as well as down, and arrows at the edges where there is more. The map in the
top panel shows the outline, at four points a tile so that it is no bigger than a wild world's. Like a shaped world it
stands by itself on the world type's backdrop with a soft dark plate under it.

**Differs from the mockup the owner saw.** The mockup showed three clear shapes with one bridge and one swamp between
them. What is built rolls all of it: the shapes often run into each other, so the outline is one irregular shape more
often than three separate ones, and a bridge or a swamp is there only when the generator's own rolls place one.

**Checks.** `test/gen.test.js` builds 1,500 great worlds after its other worlds, with every other option in play, and
for each checks the outline against its seed tile by tile, that nothing is set in the open air, that every room is part
of the maze, the room count and the fire, then plays it through like any world. `test/great.py` checks, in a browser,
the unlock at thirteen, how often one is offered and never two, the card, three great worlds' outlines, size, view, map
and fire, a tap in the open air, and one finished through its portal.

### 4.4.33 The long road

Added 26 December 2026 (the owner's pick from an ideas round on new kinds of play), in `src/road.js`: a run of worlds,
one after another, for as long as the party can keep going. It is the first part of the game where how well sparks are
spent decides how far a player gets, and it keeps a record to beat. Nothing at home is ever lost on it.

**Opening and setting out.** The long road opens after the eighteenth finished quest (an unlock sheet, "The long road";
What's new, news version 99). From then Where to?'s Other places has a tile for it, saying the best walk so far or "Not
walked yet". The tile opens a sheet that says how the road works, shows the best walk, the number of walks and the
worlds walked in all, and the party as chosen in Where to? Set out is greyed out, saying why, with no little in the
party or under 25 Rest. Setting out costs 25 Rest once for the whole walk, and wakes a sleeping Glimmerkin that has it.

**The worlds.** Each world is an ordinary generated world (`genWorld`, through `questWorld`), checked finishable like
any other, from numbers of the walk's own (`ROAD.seed`), so no two walks match: two nooks, then three vales, then realms
for as long as the walk goes, from the sixth world on. A world type never comes twice in a row. Once shaped worlds have
opened (4.4.30), vales and realms take a shape on the same odds as a portal (`rollShape`). World rules, weather, things
that move, two ways out and crossings come as they would on any quest. A road's world has no egg, no gifts, no secret
door, vault, puzzle, keepsake place, trial or journey errand, so the walk is about getting through. The top of the
quest says "Long road, world N".

**Sparks carry on.** The first world starts as a quest does: every little full, with an extra spark for high Joy, a full
decoration set or the lantern tower, and a Rally if Belly is 60 or more. After that nothing is refilled: each little starts
the next world with the sparks it finished the last with, plus 2 (`ROAD_TOPUP`), up to the most it can carry. There is
no Rally on later worlds unless a camp gave a Rally horn, and no bright finish: the sparks are what goes on. The first
world says so in a toast, and each later one says how many sparks the littles carry between them. When nobody has a
spark and no Rally is waiting, the hint at the top says so: find a way round, or Leave.

**The camp.** Stepping through a world's portal leads to a camp, not home. Its sheet shows each little's sparks, says
what comes back at the next world and how big that world is, and offers three gifts for the road, rolled from the
walk's numbers. It has to be answered: tapping outside it, its close button and the back button do nothing. Choosing a
gift sets off into the next world at once. Head home ends the walk there. The gifts (`ROAD_BOONS`):

| Gift | What it does |
| --- | --- |
| Berry snack | Every little starts the next world with 2 more sparks |
| Bigger lanterns | Every little can carry one more spark for the rest of the walk, and starts the next world with it. Offered at most twice |
| Rally horn | One Rally in the next world, whatever the Belly |
| (Kind) courage | Every little of one kind in the party, picked by the walk's numbers, starts the next world with 3 more sparks |
| Stardust purse | 25 stardust, kept however the walk ends |
| A short way | The next world is one size smaller. Not offered before a nook |
| Steady pace | From now on 3 sparks come back between worlds, not 2. Offered once |

**What it pays.** Each world finished pays what a quest's world would (its stardust, 3 for every star shard and 15 for
finishing) and 4 more for every step along the road (`ROAD_STEP`: 4 for the first world, 20 for the fifth), held until
the walk ends. Berries go to the pantry as they are found. Littles gain experience for every world as on a quest. A walk
ends from a camp, keeping everything, or by Leave in a world part way, which says "The road ends here" and keeps
everything the road has given and half the stardust found in that world. A walk that goes further than the best before
it pays 20 stardust more (`ROAD_BEST`; not on the first walk). The Glimmerkin's Joy rises by 12 when at least one world
was walked, and Belly falls by 10, once for the walk. A road's worlds do not count as quests: not towards the journey,
wishes, unlocks or today's world. They do count as visits to their world types.

**The record.** The save keeps `road` (`best`, the most worlds in one walk; `runs`, the walks; `worlds`, the worlds
walked in all). The journal's Worlds and glooms page has a line for it. Like a quest, a walk in progress is not kept if
the page is closed.

**Checks.** `test/road.py` checks, in a browser, nothing before the eighteenth quest, the unlock sheet and the tile, the
Rest taken once, sparks carried on with the top-up and the gift chosen, the camp that cannot be closed without an answer,
the hint with no sparks, heading home part way, a walk ended from a camp with the new best, the journal and an older save.

### 4.4.34 The sticker book

Added 26 December 2026 (from the same ideas round as the long road), in `src/stickers.js`: a page of the journal with a
sticker for each thing done across the game, so a player can see what there is to do that they have not done yet.

**What earns one.** Each sticker is worked out from what the save already counts (`STICKER_PAGES`), so nothing new is
counted for it, and an older save finds every sticker it has already earned the first time the journal opens (What's
new, news version 100, says so). There are four groups: Your Glimmerkin (wishes, growing up, Mythic forms, the crest,
tricks, a catch of ten, starfruit, the wardrobe), Littles (every kind, a full nest, twins, friends and their egg, growing
up, a rare little, an adventure, little games), Quests (10, 50 and 100 quests, every world type, a rare portal, a boss,
the journey's end, today's world on seven days, vaults, puzzles, locked worlds, trials, a lost little, calming a gloom,
secret doors and every bonus world, three worlds of the long road in one walk) and Home, garden and village (flowers, a
cross, a hidden place, a big build, a full decoration set, the village, the fair, requests, a picnic, a picture, a
constellation, a December gift, and on the hosted site a gift sent to a neighbour and a sleepover). A few are hidden
until found. The two neighbour stickers are left out of a page with no server, so every sticker shown can be earned.

**When.** Stickers are checked as the journal opens, never in the background, so nothing changes in the middle of play.
A sticker earned is kept with the local day it came (`stickers`, by sticker id). The journal's contents row for the
sticker book says how many are new since it was last opened; the page names them in a line at the top and rings them
in mint. Opened again, they are no longer new.

**The page.** "Stickers · N of M" at the top, then the four groups. An earned sticker is bright with its name and how it
was earned; one not yet earned is greyed, with its name and how to earn it; a hidden one shows a question mark and "A
hidden sticker" until found.

**Pages.** Every ten stickers fill a page, worth 25 stardust (`STICKER_PAGE`). A page not yet paid for shows a
"Collect 25 stardust for a full page" button at the top of the sticker page (more for more pages at once); the save keeps
the pages paid for (`stickerPages`), so each is paid once.

**Checks.** `test/stickers.py` checks, in a browser, that a fresh game has none, that hosted-only stickers are left out
of a file page, that nothing is earned while the journal stays shut, what is already done counting as it opens, the
contents row and the new ones on the page, how-to lines, hidden stickers, a full page paid once, and an older save.

### 4.4.35 Expeditions

Added 26 December 2026 (from the same ideas round as the long road), in `src/trips.js`: littles set off by themselves
to a world type for a few hours and come home with what they found. It gives a player something to come back for.

**Opening.** Expeditions open after the ninth finished quest (an unlock sheet, "Expeditions"; What's new, news version
101). From then Where to?'s Other places has a tile for them, saying how many are out and when the next is home, or
"Send littles exploring".

**Sending.** The sheet lists the expeditions out, each with its littles, its world type, how long until it is home and
"Call home early". Below, while fewer than two are out (`TRIP_MAX`) and the nest has two or more littles: up to two
littles from the nest (`TRIP_LITTLES`), a world type from those visited, and Short (2 hours) or Long (8 hours), with a
line on what that brings. Send them off is greyed out until a little is chosen. One little always stays in the nest, and
a third pick, or a pick that would leave the nest empty, is refused in a toast. Littles in the burrow do not go. A
little sent leaves the nest and the party (Where to? fills the party again as it does when a party is empty) and is kept
in the save with the expedition (`trips`: `to`, `len`, `at`, `back`, `seed` and the littles themselves in `ls`), as a
little on a sleepover is kept in `sleep`. Today's little wish, little game ask or offer for that little is dropped.

**Coming home.** Every few seconds, while the nest is in view with no sheet open and no room shown, an expedition whose
time is up comes home: its littles go back to the nest, or the burrow when the nest is full, and a sheet, "Home from
(world type)", shows what they brought. One comes home at a time. What they bring is rolled from the expedition's own
seed, so it is the same whenever it is worked out (`tripFinds`):

| Length | Berries of the world type's own, for each little | Stardust, for each little | Experience, for each little | Sometimes |
| --- | --- | --- | --- | --- |
| Short, 2 hours | 2 to 3 | 8 | 4 | Nothing more |
| Long, 8 hours | 5 to 7 | 25 | 10 | About one in three: a map piece (while under three), a starfruit or a tool |

A little whose kind is the world type's own finds 2 more berries. Called home early, an expedition's littles come home
at once with nothing. The journal's Pictures and the nest page counts the expeditions home (`j.trips`) and those out.

**Checks.** `test/trips.py` checks, in a browser, nothing before the ninth quest, the unlock sheet and the tile, the
choices on the sheet, two littles at most, one always home, leaving the nest and the party, two out at most, calling
one home early with nothing, waiting while a sheet is open, coming home with the finds worked out for it and
experience, the journal and an older save.

### 4.6 The save document

The whole game state for one player is a single JSON object, `S` in `src/game.js`, of a few kilobytes. It
carries a format version (`v: 1`) and the time it was last saved (`savedAt`).

Fields added after the move get a default in `afterLoad`, so older saves load unchanged: `wish` (today's wish)
`j.wishes` (wishes granted), `j.pairs` (pair skills used), `pet.ate` (berries ever eaten, by element) and
`pet.form` (the Mythic form), `pet.nine` (the heads-up one level before Mythic has been shown, 4.2.2), `pet.forms`, `pet.since` and an elder's `forms` (the forms learnt, 4.2.3), `circles`, `j.qNight`, `j.qWeather` and `j.qFriends` (circle one, 4.2.4), `formAt` (when each form came, 4.2.5), `pet.since.q.qTrials` and `qGames` (later circles, 4.2.6), `friends` (quests finished together, by pair of littles), `lwish` (today's little wish), `reg` (the journey: `i` the current region, `n` the quests counted
there, `built` the nest pieces built, `order` this journey's regions in order, `quarters` the first journey's order for the garden's quarters), `j.regions` (regions beaten), `seen` (unlocks shown), `news` (the last news
version shown), `today` (today's world: `day`, `done`), `j.days` (days today's world was finished), `advent` (December's gifts:
`y`, `got`), `j.gifts` (gifts opened), `j.frost` (frostberries eaten), and on an egg `kinds`, `from` and `pair`
(a friends' egg, with `pair` on the little it hatches and on its `away` entry) with `j.feggs` (friends' eggs laid), `j.rules` (visits made while a world's rule applied, by world type) and `j.bonus`
(visits to each bonus world), `road` (the long road's record: `best`, `runs`, `worlds`, 4.4.33), `stickers` and `stickerPages` (the sticker book, 4.4.34), `trips` and `j.trips` (expeditions, 4.4.35), `sky` (constellations kept from Starweave), and for nest play (4.3.1) `spot` with `j.spots` and `j.spotKinds`, `j.catchBest`, `pet.tricks`, `muck` on a little, `keeps`, `offer`, `j.tower`, `dream`, `j.copyBest` and `pics`, for a new generation (4.4.8) `gen`, `elders`, `heir`, `nestSeed`, `reg.most`, `reg.stars`, `pet.born`, `pet.q0`, `pet.visits`, `pet.hue0` and `el` on a picture, for dressing up (4.4.9) `wardrobe`, `pet.wear` and `wear` on an elder and a picture, and for the garden (4.4.7) `garden`, `tend` on a little, `j.flowers` and `j.picked`, for visitors `garden.seen`, and for a flower crown `pet.crown` and `crown` on a picture's `pet`. `burrow` (the burrow, 4.4.7: `littles` and `eggs`, or null before it is dug). `j.toolTold` (the tools whose first glow has been explained, 4.4.10), `j.lockTold` (the kinds of lock whose first meeting has been explained), `mark` on a little, on an adventure and on a picture's little (a starfruit mark of its own), `j.littleStars`, `j.sold`, `j.puzzles`, `j.songs`, `j.shrines`, `j.banners`, `portals.banner`, `j.vaults` (treasure vaults opened), `j.locked` (locked worlds visited) and `portals.locked` (the locked world on offer, with `needs`). `j.swaps` (eggs swapped at the trader), `away`, `awayNo` and `j.away` (adventures, 4.3). For the story of the glooms (4.4.11) `story` (`told`), `calmed`, `j.calmed` and `j.calmedBoss`. For Glimmer village (4.4.12) `village` (`roles`, `tended`, `stall`). For little games (4.3.3) `gask` and `j.games`. For the requests board (4.4.13) `req`, `favours` and `j.requests`. For the picnic basket (4.4.14) `basket` and `j.picnics`. For the hatchery (4.4.15) `chose` on an egg and `j.chosen`. For big builds (4.4.16) `builds`. For trials (4.4.17) `j.trials` (`tried`, `won`, `kinds`, `seeds`). For things that move (4.4.19) `j.moveTold` and `j.lostHome`. For two ways out (4.4.20) `j.twoTold`. For weather (4.4.21) `j.weatherTold`. For the cooking pot (4.3.4) `pot`. For rooms of the nest (4.3.7) `rooms`. For village builds (4.4.22) `village.builds`, `village.used` and `village.made`. For evenings at the fire (4.4.27) `village.sang` and `j.songs`. For the glooms' cottage (4.4.28) `village.gloomsTold`. For rain showers (4.4.23) `garden.rainFrom` and `garden.rainTold`. For the pond (4.4.26) `garden.dive`, `garden.frogs` and `j.dives`. For things put where you like (4.3.6) `place` and each keepsake's `a`. For the Saturday fair (4.4.24) `fair` and `j.fairs`, and for the flower show (4.4.25) `j.shown`. For neighbours (4.4.29) `j.visits`, `j.sent`, `j.got`, `j.marks`, `j.sleeps`, `nbh` (hearts last told, by neighbour), `j.filled` (requests filled by a neighbour's gift), `from` on a picture (the neighbour who sent it), `sleep` (a sleepover asked for or away: `id`, `to`, `name`, `state`, with `lid` while asked and `l` and `back` while away; null otherwise) and `met` on a little.

Loading and storing happens in one place: `loadLocal`, `saveLocal`, `save`, `initCloud` and `pushCloud`. That
is the only part of the game the hosted version changes. The rule it applies stays the same: the newer of
the browser copy and the account copy wins, and a browser that is behind picks up the account copy.

The account copy lives in one of two stores behind the same two calls, `get` and `set`: the Claude artifact
store when the game runs inside Claude, and this server (`GET` and `PUT /api/save`) when it is hosted. A guest
on the hosted site has no account copy and saves in the browser only.

On the hosted site the browser also remembers which account its copy belongs to (`glimmerkin.account`), so
that one player's creature is never pushed into another's account:

| The browser holds | The account holds | What happens at sign-in |
| --- | --- | --- |
| Nothing, or this account's creature | A creature | The newer copy wins, or the player chooses (below) |
| A guest's creature | Nothing | The guest's creature becomes the account's |
| A guest's creature | A creature | The account's creature is shown. The guest's is set aside in the browser (`glimmerkin.guest`) and the account page offers to bring it in |
| Another account's creature | Anything | The account's creature is shown, or a new one hatches. Nothing is copied across |

If the server cannot be reached the game keeps saving in the browser and tries again: every 8 seconds for a
save, every 15 seconds for sign-in state (every minute while the device says it is offline), without
interrupting play and with no limit, so a phone that was offline for days still catches up. It also tries
straight away when the device comes back online or the game comes back into view (added 14 November 2026).
While the account copy is behind, the "?" sheet says so: "You are offline. Progress is saved on this device and
will reach your account when you are back online." A game opened offline does not yet know who is signed in;
if this browser's creature belongs to an account (`glimmerkin.account`), it says the same, without the
username.

**Two devices, one account** (added 14 November 2026). The account copy has a count, `rev`, that the server adds
one to on every write. The browser remembers which copy it last read or wrote (`glimmerkin.base`: the account,
that `rev`, the save's `savedAt` at that moment, and `away`, whether anything was played here since while the
account was out of reach) and sends that `rev` as `base` with each save. The server stores the save only if the
account still holds that copy; otherwise it answers 409 `other_device` with the account's copy and its `rev`.
`savedAt` only ever goes up on a device, so a change counts as one even where the clock is behind; clocks no
longer decide between devices.

| Since the copy it grew from, this browser | The account | What happens |
| --- | --- | --- |
| Has nothing new | Has nothing new | Nothing |
| Played, online | Has nothing new | This browser's copy is sent |
| Has nothing new, or played only while online | Was played elsewhere | The account's copy is taken, at the nest or when the quest ends, as before |
| Played while out of reach | Was played elsewhere | The player chooses, at the nest |

Choosing: a sheet, "Two copies of Pip" (or "Two different creatures"), shows both: who it is, bond level, quests,
littles, stardust and when each was last played, as "This device" and "Your account, from another device". Tapping
one keeps it and replaces the other. Its "Keep a copy" button opens the copy code first, for anyone who wants
both. Until the player chooses, this device keeps saving here only and nothing is sent. Signing out forgets
`glimmerkin.base` with the creature. A save that names no `base`, from a game page older than this rule, is
treated as before: stored if its `savedAt` is not older than the stored one, and the count still goes up.

**Keep a copy.** The "?" sheet has a "Keep a copy" button that shows the whole save as a code, `GLIM1.` followed
by the save in base64. Pasting it into the account page brings that creature into the account. This is also how
the owner's creature leaves the Claude-hosted version. In the Google Play app, which has no account, the "?" sheet
also has "Bring in": paste a code, see which creature it holds (name, bond level, quests, when it was saved) and
which one it replaces, then "Bring in <name>", "Keep a copy of <name> first" or "Back". This is how a creature
moves from the website into the app, and from one phone to another by hand. A code that cannot be read says so and
asks for the whole code again.

## 5. Architecture

Three containers in one Docker Compose stack (the game server, Postgres and the backup job), reached from
the internet through a Cloudflare Tunnel.

```
Browser ── HTTPS ──> Cloudflare ══ tunnel ══> Game server (Node) ──> Postgres
 the game,           glimmerkin               port 7777              accounts, sessions,
 with a local        .flokr.io                serves the game,       saves
 copy of the save                             sign-in, saves,             │
                                              owner page                  └──> nightly encrypted
                                                                               backup, off the server
```

**The game server listens on port 7777.** That number is fixed: the compose file publishes it and the tunnel
points at it. Nothing else on the server is opened to the internet; the tunnel dials out.

| Part | Choice | Why |
| --- | --- | --- |
| Game client | The existing plain JavaScript, built by `build.sh` | It is finished. A canvas game gains nothing from a framework |
| HTTPS front door | Cloudflare Tunnel, set up by the owner | No port is opened on the server, and Cloudflare handles the certificate |
| Server | Node 22, TypeScript, Fastify | The stack Roost and Scout use; Fastify is small and validates input by schema |
| Database | Postgres 16, reached with the `pg` client | One JSON document per player fits a `jsonb` column |
| Password hashing | `argon2` (argon2id) | The current recommended algorithm for stored passwords |

### Install

The stack is installed and updated with commands kept in the repository's README. They must stay this short:

```sh
git clone https://github.com/stepclrk/glimmerkin.git /opt/stacks/glimmerkin
cd /opt/stacks/glimmerkin
sh setup.sh                 # creates .env and fills in the secrets; never changes a value already set
docker compose up -d --build
```

The folder is the owner's choice. The game is then at `http://<server>:7777/play`. The owner adds a Cloudflare Tunnel public hostname,
`glimmerkin.flokr.io`, pointing at `http://localhost:7777`. To update: `git pull && sh setup.sh && docker compose up -d --build`.

The first owner account is made once with `docker compose exec web node dist/cli.js owner <username>`, which
prints a one-time password. The same command is the way back in if the owner is locked out.

The compose file publishes `7777:7777`. Where `cloudflared` runs directly on the same host, setting
`BIND_ADDRESS=127.0.0.1` in `.env` keeps the port off the rest of the network. Where `cloudflared` runs in a
container or on another machine, `localhost` is not this server from its point of view: the tunnel points at
the server's LAN address on port 7777 and `BIND_ADDRESS` stays at its default.

### Pages

| Address | What it serves |
| --- | --- |
| `/` | The landing page. A browser that has played before goes straight to `/play`; `/?home` shows the page anyway |
| `/play` | The game. Never requires sign-in |
| `/signin`, `/join` | Sign in; create an account (a username and a password, nothing else) |
| `/account` | Account details, change password, sign out, import a save, delete |
| `/owner` | The owner page. Owner role only |
| `/privacy` | What is kept and how to have it deleted |

**The home screen.** A phone can keep the game on its home screen and open it full screen, like an app. It is
still the same web page; nothing is downloaded from an app store. The server makes this possible:

| Address | What it serves |
| --- | --- |
| `/manifest.webmanifest` | Name, `start_url` `/play`, `display` `standalone`, colours, icons |
| `/icons/icon-192.png`, `/icons/icon-512.png` | The icon, also used as the maskable icon. Drawn in code in `server/src/install.ts`, not stored as a file |
| `/apple-touch-icon.png` | The same icon at 180 pixels, for iPhone and iPad |

When the server sends `/play` it adds the tags that point at these to the page's head, so the game's own page
stays the same inside Claude and from a file. The landing page carries the same tags.

In the game (`src/homescreen.js`), on the hosted site, on a phone or tablet, and not already opened from the
home screen, the game offers this once per device: at a start, to a player who has finished a quest, when
nothing else is due to be shown. The answer is kept in the browser (`glimmerkin.homescreen`), not the save,
because it belongs to the device. Where the browser offers its own install prompt (Chrome on Android), the
sheet's "Add to home screen" button opens it. iPhone and iPad have no such prompt, so the sheet shows the
three Safari steps (Share, Add to Home Screen, Add); other browsers get their menu's steps. The "?" sheet
keeps an "Add to home screen" card for as long as the game is not on the home screen.

**New builds.** A phone keeps the game open in the background, above all one opened from the home screen, which
has no reload button, so a copy can run for days after a newer build is out. When the server sends `/play` it adds
the build the page is (`<meta name="glimmerkin-build">`, from a hash of the page), and `/build.json` names the
current one. The game asks for it, at most once a minute, when it comes back into view and every 20 seconds while
open. When there is a newer build it saves and reloads, but only at the nest, with no sheet open and no finger on
the screen for 8 seconds (or straight away when it has just come back into view). In a quest, the garden or a bonus
world it waits until the player is home.

**Offline.** The game opens with no connection (added 14 November 2026). On the hosted site the game starts a
service worker, `/sw.js` (from `src/sw.js`, copied beside the page by `build.sh`), whose scope is `/play` only.
It keeps a copy of the game page on the device: the copy is taken when the worker first installs and refreshed
every time the page comes from the server. The server's page always comes first; the kept copy is shown only when
the device is offline, the server answers with an error (a tunnel with nothing behind it answers 502), or the
server takes more than 6 seconds. The typefaces are kept the same way, so the game looks the same offline once
they have loaded once. Nothing else is kept: `/build.json`, the account and saves always go to the server, so
the check for a newer build simply finds nothing while offline, and the reload at the nest happens once the
server answers again. The worker has its own narrow policy (it may fetch only this site and Google Fonts), and
the game page's policy allows `worker-src 'self'`. Inside Claude and from a `file://` page no worker is started.
The pages around the game are not kept: signing in, joining and the account page need the server.

**The back button.** On the hosted site, in a browser, the home screen app and the Google Play app alike, the
phone's back button (or the browser's) steps back one level in the game instead of leaving it (added 15 November
2026). It closes the open sheet, or goes back to the sheet it was opened from where that sheet has a "Back" button
(a little back to Littles, a picture back to the journal); it closes the berry tray; in the garden it goes back to
the nest; in a bonus world it ends the visit and goes back to the quest; in a quest it asks "Head home?", where back
again means Stay. A sheet that waits for a choice stays open. At the nest with nothing open, back leaves the game
as before. It works by keeping up to four entries of the game's own in the page's history, all at `/play`, while
anything is open, and none at the bare nest. Chrome skips entries a page adds without a tap since the last press of
back, so entries are only added after a touch: several presses of back in a row without touching the game can
still reach the bare nest's entry and leave. A sheet that opens by itself, with no tap since the last press, gets
its entries at the next touch. Leaving for the sign-in or join page, a link in a sheet, or the reload for a new build first takes the game's entries off, so back from those pages is the nest. Nothing goes to the server, so it works offline. Inside Claude and from a `file://`
page the history is left alone. The Google Play app leaves the history alone too: Android's back button asks the
game for the same one step back (`appBack` in `src/app.js`), and the app goes to the background only when the game
answers that the nest is bare.

Inside the game, the "?" sheet says whether progress is saving to an account or only to this browser, links
to sign in or to the account page, and has a "Keep a copy" button. On the hosted site, a guest also sees a
small "Playing as a guest" sign at the nest, beside the bond bar (added 13 November 2026). Tapping it says the
creature is saved in this browser only and offers "Create an account", "Sign in" and "Not now". It never
blocks play and is not shown during quests, when signed in, inside Claude or from a `file://` page. Those are
the game's only new controls for accounts. The same sheet's "What's new" button belongs to the game (4.4.3).

### Notes from the nest

The game kept on a phone's home screen can leave a note on the phone when something nice happens
(`src/notes.js`, and the service worker `src/sw.js`). There is no server push and nothing about it is sent
anywhere. The page writes a short list of what is coming into the device's cache (`glimmerkin-notes`,
`/play/notes.json`): when each little away is next due to send a picture, the December gifts not yet opened (at
8:00 on their day), flowers the player tended that will open in the garden, and the next seven of today's worlds
(at 8:00). It looks 30 days ahead and is rewritten a moment after each save. The browser wakes the service worker
in the background (periodic background sync, tag `glimmerkin-notes`, at most every 12 hours), and the worker shows
at most one note a day, only between 8:00 and 20:00, never twice, never one more than two days late, and only of
a kind the player switched on. Tapping a note opens the game. Notes are never about hunger or tiredness.

Every kind starts off. The "?" sheet on the hosted site has a Notes button: four switches (a little sends a
picture, a December gift, flowers in bloom, today's world) and Turn all off. Switching one on asks the phone for
permission to show notifications. The choice is kept in the browser (`glimmerkin.notes`), not the save, because
it belongs to the device. Periodic background sync is in Chrome on Android, for a site kept on the home screen;
where the phone will not allow it, the sheet says so in a sentence and the switch stays off. iPhone and iPad do
not offer it.

In the Google Play app the same list goes to the app instead of the cache (`setNotes`), and the app keeps the same
rules with Android's own parts: one inexact alarm for the next moment a note could be due, set again after the phone
restarts or the app updates, and a notification channel called "Notes from the nest". Switching a kind on asks
Android for permission to show notifications (Android 13 and later); if it is refused the sheet says where to
allow it. Tapping a note opens the app.

**Not built: a home screen widget.** A widget on Android's home screen would be native code in the Google Play
app's Android project (`android/`).

### The Google Play app

Added 1 January 2027, replacing the Trusted Web Activity of November (pull request 99, never merged), which only
opened `https://glimmerkin.flokr.io/play` and so needed the website. Stephen chose a fully standalone app: **the
game ships inside the app and the app never talks to the website or any other server.** The website carries on as
it is, with accounts, saves across devices and Neighbours.

- **What it is.** `android/`: a small Android project in Java with no libraries beyond the Android SDK. One screen
  holds a WebView showing the built game page, which `android/page.sh` copies into the app's assets. Package
  `io.flokr.glimmerkin`, Android 10 (API 29) and later, targeting API 36 as Google Play requires. The page is served
  from inside the app at `https://appassets.androidplatform.net/`, which stays the same from version to version, so
  the game's own storage survives updates. Every other address is refused, and the app has no INTERNET permission.
- **Typefaces.** The page normally takes Mystery Quest and Nunito from Google Fonts. `android/page.sh` swaps that
  for copies kept in the app (`android/app/src/main/assets/fonts/`, SIL Open Font License, from Fontsource), so
  they show with no connection and nothing is fetched.
- **The game in the app.** The app adds `window.GlimmerkinApp` before the page runs, which sets `APP` in
  `src/game.js`. The game then behaves as it does from a `file://` page: no account, no sign-in links, no
  Neighbours (they need the website), no home screen offer, no update check, no service worker, and the hosted-only
  stickers and What's new items are left out. `src/app.js` is the game's side of the bridge.
- **The save.** The save lives on the phone, in the WebView's storage as on the web, with a copy written to the
  app's own files (`save.json`) two seconds after a change and at once when the app goes out of view. Android's
  backup includes only that file, so a new phone restored from the player's Google account starts from it when
  the WebView's storage is empty. The "?" sheet says: "Progress is saved on this phone. Android's backup keeps a
  copy with your Google account when backup is switched on, and Keep a copy gives you a code to move <name>
  yourself." Keep a copy and Bring in (4.6) move a creature by hand, including from the website.
- **Pictures, back, notes.** Pictures go to the phone's photos (4.3), the back button steps back through the game
  (The back button, above), and notes from the nest are Android notifications (Notes from the nest, above).
- **Permissions.** Only `POST_NOTIFICATIONS` (asked for when a note is switched on) and `RECEIVE_BOOT_COMPLETED`
  (to set the next note again after a restart). CI fails if any other appears.
- **Privacy.** The app collects nothing and sends nothing; uninstalling it removes everything but a backup the
  player's own Google account keeps. On Google Play's Data safety form: no data collected, no data shared.
- **Updates.** A change to the game reaches the app only in a new release: the "Android release" workflow, run by
  hand, builds and signs the bundle from the branch it is run on, with the upload key in GitHub secrets
  (`android/README.md`). Paid on Google Play with no adverts and no in-app purchases (decided 14 November 2026).
- **Tests.** `test/app.py` plays the app's page in a browser with a stand-in bridge. CI builds the app, checks its
  permissions, and runs it on an Android 15 emulator (`android/device-test.sh`, `test/android.mjs`): the game
  opens with its typefaces and nothing fetched, the save copy, a restored phone, a picture in the photos, notes
  handed over, and the back button.


### API

All bodies are JSON. All routes except sign-up and sign-in need a session.

| Route | Purpose |
| --- | --- |
| `POST /api/signup` | Username and password; optionally a guest save to adopt |
| `POST /api/signin`, `POST /api/signout` | Start and end a session |
| `GET /api/me` | Who is signed in, and their role |
| `GET /api/save` | The account's save, its `savedAt` and its `rev` (0 when there is none) |
| `PUT /api/save` | Store a save that names the `rev` it grew from as `base`. Refused (409 `other_device`) if another device saved since; the reply carries that copy and its `rev`. Without `base`, refused (409 `newer_save`) if the stored copy is newer |
| `POST /api/save/import` | Replace the account's creature with one from a copy code or a save. Stamped as saved now, so every device takes it |
| `POST /api/password` | Change password |
| `DELETE /api/account` | Remove the account and its save. Needs the password again. Refused for the only owner |
| `GET /api/owner/players`, `POST /api/owner/players/:id/reset`, `DELETE /api/owner/players/:id` | Manage players |
| `GET /api/owner/summary` | Player count and when the last backup ran |
| `GET /api/save/summary` | The creature's name and form and when it was last saved, for the account page |
| `GET /api/neighbours` | The account's neighbour code, its neighbours (with creature and form once both said yes, and whether a gift went today), asks waiting and gifts waiting |
| `POST /api/neighbours` | Ask to be neighbours, by `code` |
| `POST /api/neighbours/accept`, `POST /api/neighbours/remove` | Say yes to an ask; end a neighbourship, an ask or one's own ask, both ways (by `username`) |
| `GET /api/neighbours/nest?username=` | A neighbour's nest as a picture: their creature and littles at home, nothing else |
| `POST /api/gifts`, `POST /api/gifts/open` | Send a neighbour one gift a day (`to`, `item`: a berry, `seed:<kind>`, `tool:<id>`, `charm:<id>` or `pic` with `data`); open every gift waiting (each with `data` for a picture) |
| `GET /api/neighbours`, hearts | Each neighbour both ways also carries `days` (days spent together) and `hearts` (0 to 4) |
| `POST /api/neighbours/wants` | What today's requests board asks for that a neighbour could give (`wants`, three at most); `GET /api/neighbours` shows each neighbour's for today as `wants` |

### Sign-in flow

1. A username and a password create an account. Anyone can do it; there is no invite code.
   A username is 3 to 20 letters, numbers or underscores, and is unique whatever its capitals.
2. Signing in sets a session cookie that lasts 30 days.
3. Every save is checked against that session, then written to the player's row.
4. An owner reset issues a one-time password. The player must choose a new one at next sign-in. Until they
   do, the account can do nothing else.
5. Signing out also clears the creature from that browser, after bringing the account up to date, so that
   whoever plays there next starts with their own.
6. Changing a password, or an owner reset, signs the account out everywhere else.

## 6. Data model

| Table | Columns |
| --- | --- |
| `accounts` | `id` uuid, `username` unique and case-insensitive, `password_hash`, `role` (player or owner), `must_change_password`, `created_at`, `last_seen_at` |
| `sessions` | `token_hash`, `account_id`, `created_at`, `expires_at` |
| `invites` | `code`, `created_at`, `used_by`, `used_at`, `cancelled_at`. No longer read or written since sign-up opened; kept so the codes already used stay on record |
| `saves` | `account_id` (one row per account), `doc` jsonb, `saved_at`, `rev` (the copy's count, from 1), `updated_at` |
| `neighbour_codes` | `account_id`, `code` (unique), `wants` and `wants_day` (what the requests board asks for, and the UTC day it was told) |
| `neighbours` | `account_id`, `other_id`, `created_at`: one row per ask; both ways makes neighbours |
| `gifts` | `id`, `from_id`, `to_id`, `item` (a berry, seed, tool, charm or picture), `data` (a picture, as drawing needs it), `day` (UTC day, one gift a day per pair), `created_at`, `opened_at` |
| `neighbour_blocks` | `account_id`, `other_id`, `created_at`: `account_id` said no thanks to an ask from `other_id` |
| `sleepovers` | `id`, `from_id` (one at a time), `to_id`, `little` (as drawing needs it), `tz`, `state` (asked or staying), `asked_at`, `back_at`, `friend`, `host_pet` (as drawing needs them) |
| `marks` | `id`, `from_id`, `to_id`, `kind` (wave, heart, flower, star, thanks, fair, or visit and sleep, which are seen at once and only count days for hearts), `item` (the berry a thank-you is for, or the place at a fair, 1 to 4), `day` (one wave, heart, flower or sparkle a day per pair, and one fair), `created_at`, `seen_at` |

Removing an account removes its sessions, its save, its code, its neighbours and asks, its no thanks either way,
gifts sent or waiting, marks left either way, and sleepovers either way.

## 7. Integrations

- **Google Fonts**, for the game's two typefaces and the three Flokr typefaces on the surrounding pages.
- **GitHub**, for the code and automated checks.
- **Cloudflare**, for the tunnel and the certificate at `glimmerkin.flokr.io`.
- Nothing else. No email service, analytics, payments or third-party sign-in.

## 8. Security and privacy

Encryption is on by default at every hop the project controls.

- **In transit.** Players reach the game over HTTPS only, ended at Cloudflare and carried to the server inside
  the encrypted tunnel. Port 7777 itself speaks plain HTTP and is never exposed to the internet. Cloudflare
  can read what passes through it, sign-in requests included; that trust is accepted. Sign-in cookies are
  marked `Secure`, so signing in works only through the HTTPS address, not directly on port 7777.
- **Passwords.** Stored as argon2id hashes. Minimum 10 characters. Never logged.
- **Sessions.** A random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. Only its hash is stored.
  Sessions that have run out are deleted at the next sign-in.
- **Sign-in attempts.** Rate-limited per address and per username. The player's address is read from
  Cloudflare's `CF-Connecting-IP` header. In any ten minutes: 20 sign-in tries per address, 5 wrong
  passwords per username, 10 sign-up tries per address. Sign-up is open, so that per-address cap is the only
  limit on how many accounts can be made; there is no site-wide cap and no CAPTCHA.
- **Requests that change data.** Must be JSON and carry the site's own `Origin`.
- **Saves.** Capped at 256 KB and checked for the expected shape and version before they are stored. A player
  can edit their own save in the browser. That is accepted, because nothing compares players.
- **Backups.** A nightly `pg_dump` at 03:00 UTC, gzipped and encrypted with AES-256 as it is written, using a
  passphrase from the environment file, with 14 days kept. Nothing readable is ever written to the backups
  folder. They are written to `BACKUP_DIR`, by default `./backups` beside the stack. That default is on the
  same server: the owner points `BACKUP_DIR` at storage elsewhere, or copies the folder off the server, and
  keeps a copy of the passphrase somewhere else. Restoring is three commands in the README, and the automated
  checks restore into an empty stack on every pull request.
- **Secrets.** In the stack's environment file on the server, never in the repository.
- **Notes from the nest.** Made on the phone from the save it already holds. Nothing about them is stored on
  the server or sent to any push service.
- **Neighbours.** No chat and no free text. A username is shown only to a player whose code was typed in or who
  said yes; a creature's name, form and nest picture only between two players who both said yes. The nest picture
  is built on the server from a short list of drawing fields, never the whole save. Codes are 8 characters from 32
  (about 10^12), made with a secure random source.
- **Personal data.** None beyond a made-up username. The `/privacy` page says so in plain words and tells a
  parent how to have an account deleted.

This is a design position. It is not legal advice.

## 9. Screens

The game's own screens are the game as built (section 4). Their menus and text screens were rearranged for phones on
3 December 2026 (4.1.2 and the sections each change names); the game's look and play were not changed.

The pages around the game are approved designs in the Flokr Design System:
[Glimmerkin screens](https://claude.ai/artifact/Pcg8zAG6uEWKsRahgF6P3q).

| Screen | Address |
| --- | --- |
| Landing page | `/` |
| Sign in | `/signin` |
| Create account | `/join` |
| Account | `/account` |
| Owner page | `/owner` |

Related: the [brief](https://claude.ai/artifact/KtahfRyFqTrnd4MLNgYDHd) and the
[kickoff board](https://claude.ai/artifact/AcVtKA9ZYC61iyydRMehF4).

## 10. Build order

The game comes first. Each step leaves something a player can use.

1. **The game, hosted.** Serve the existing build at `/play` from the Docker stack on port 7777, installed
   with the README commands. Guest play works exactly as today, saving in the browser.
2. **Automated checks.** Build, the generator test and the browser playthroughs on every pull request.
3. **Accounts and saves.** Database, sign-up with an invite code, sign-in, the save routes, and the game's
   storage swapped from the Claude store to the server.
4. **Guest to account, and import.** A guest's creature moves into a new account; an exported save imports.
5. **Owner page.** Invite codes, password reset, account removal.
6. **Landing, account and privacy pages.**
7. **Backup,** and a restore tested once.
8. **Go live.** The owner points the Cloudflare Tunnel at port 7777 for `glimmerkin.flokr.io`, creates the owner
   account, sends the first invite codes, and brings their own creature across with "Keep a copy". The steps
   are under "Going live with accounts" in the README.

## 11. Open questions

Answered by the build and the first install:

| Question | Answer |
| --- | --- |
| Which server does it run on? | `flokr-webserver`, as a stack in `/opt/stacks/glimmerkin`. Live at `glimmerkin.flokr.io` since 11 November 2026 |
| Is the site open to anyone with the address? | Yes, for guest play and for accounts. Accounts were by invite code until 13 November 2026 |
| Can guests play without an account? | Yes. Rule 2 in the overview depends on it |
| Who creates a child's account? | Anyone can, the child included. A parent who wants it gone deletes it from the account page, or asks the owner |
| Where do backups go? | `BACKUP_DIR`, by default `./backups` beside the stack |
| When is the starlit egg laid (4.4.8)? | When the Glimmerkin is Mythic and the journey is complete, both. Either alone would come at about 20 quests and cut the first journey short |
| Do elders have needs (4.4.8)? | No. A second creature to feed would turn the reward into a chore |
| How many elders are drawn at the nest (4.4.8)? | The most recent one. The rest are in the family tree, so the nest never fills up |

Still open, for the owner:

| Question | Working assumption |
| --- | --- |
| Which storage off the server do backups reach? | None yet. Until `BACKUP_DIR` points elsewhere, or the folder is copied off, losing the server loses the backups too |
| Does the tunnel run on the same host as the stack? | If `cloudflared` runs directly on the host, set `BIND_ADDRESS=127.0.0.1` |
| Is the database volume on encrypted storage? | Depends on the server. Backups are encrypted either way |
