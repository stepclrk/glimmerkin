/* ===== Expeditions (4.4.35): littles set off to a world type for a few hours and come home with what they found ===== */
// A little on an expedition leaves the nest (kept in S.trips, as a little on a sleepover is kept in S.sleep) and comes
// home when its time is up, checked every few seconds while the nest is in view with nothing open, so the sheet that
// tells of it never lands on top of another. What it brings is rolled from the expedition's own seed.
const TRIP_MAX = 2;          // expeditions out at once
const TRIP_LITTLES = 2;      // littles on one expedition
const TRIP_LENS = { short: { hours: 2, label: 'Short', berries: [2, 3], dust: 8, xp: 4, find: 0 }, long: { hours: 8, label: 'Long', berries: [5, 7], dust: 25, xp: 10, find: 0.35 } };
const tripsOpen = () => unlocked('trips');
const berryPl = el => BERRY[el].replace(/y$/, 'ie') + 's';
const tripDraft = { ids: [], biome: null, len: 'short' };
function tripLeft(t) {
  const m = Math.max(1, Math.ceil((t.back - Date.now()) / 60000));
  return m < 60 ? m + (m === 1 ? ' minute' : ' minutes') : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
}
/* Littles who could go: in the nest, not the only one left there. */
const tripCan = () => S.littles.length > 1 && S.trips.length < TRIP_MAX;
function tripsTile() {
  const n = S.trips.length, soon = n ? S.trips.slice().sort((a, b) => a.back - b.back)[0] : null;
  return placeTile('trips', 'thing:map', 'Expeditions', n ? n + ' out, home in ' + tripLeft(soon) : 'Send littles exploring');
}
function openTrips(back) {
  const seen = BIOMES.filter(b => S.j.biomes[b.id]);
  if (!tripDraft.biome || !seen.some(b => b.id === tripDraft.biome)) tripDraft.biome = (seen[0] || BIOMES[0]).id;
  tripDraft.ids = tripDraft.ids.filter(id => S.littles.some(l => l.id === id)).slice(0, Math.min(TRIP_LITTLES, S.littles.length - 1));
  const out = S.trips.map((t, i) => { const B = BIOMES.find(b => b.id === t.to) || BIOMES[0];
    return '<div class="card"><span class="pt">' + t.ls.map(l => '<canvas data-ic="kind:' + l.kind + '" data-size="36"></canvas>').join('') + '</span><div class="tx"><strong>' + esc(t.ls.map(l => l.name).join(' and ')) + '</strong><small>Exploring ' + esc(B.name) + ' · home in ' + tripLeft(t) + '</small><div class="btns" style="position:static;margin-top:6px"><button class="btn" data-do="early" data-i="' + i + '">Call home early</button></div></div></div>'; }).join('');
  let form = '';
  if (S.trips.length >= TRIP_MAX) form = '<p class="dim">Two expeditions are out, the most at once. Another can set off when one comes home.</p>';
  else if (S.littles.length < 2) form = '<p class="dim">One little always stays in the nest with ' + esc(S.pet.name) + '. With two or more in the nest, one can set off.</p>';
  else {
    const L = TRIP_LENS[tripDraft.len], B = BIOMES.find(b => b.id === tripDraft.biome);
    const why = !tripDraft.ids.length ? 'Choose a little to send.' : '';
    form = '<h3>Send littles exploring · up to ' + TRIP_LITTLES + '</h3><div class="party strip">' + S.littles.map(l => '<button class="pick ' + (tripDraft.ids.includes(l.id) ? 'in' : '') + '" data-do="pick" data-id="' + l.id + '" aria-pressed="' + tripDraft.ids.includes(l.id) + '"><canvas data-ic="little:' + l.id + '" data-size="44"></canvas>' + esc(l.name) + '</button>').join('') + '</div>' +
      '<h3>Where to</h3><div class="party strip">' + seen.map(b => '<button class="pick ' + (b.id === tripDraft.biome ? 'in' : '') + '" data-do="to" data-b="' + b.id + '" aria-pressed="' + (b.id === tripDraft.biome) + '"><canvas data-ic="biome:' + b.id + '" data-size="44"></canvas>' + esc(b.name) + '</button>').join('') + '</div>' +
      '<h3>How long</h3><div class="party strip">' + Object.keys(TRIP_LENS).map(k => '<button class="pick ' + (k === tripDraft.len ? 'in' : '') + '" data-do="len" data-k="' + k + '" aria-pressed="' + (k === tripDraft.len) + '">' + TRIP_LENS[k].label + '<br>' + TRIP_LENS[k].hours + ' hours</button>').join('') + '</div>' +
      '<p class="dim" style="margin-top:8px">' + (tripDraft.len === 'long' ? 'Eight hours away: a pile of ' + berryPl(B.el) + ', ' + L.dust + ' stardust, and sometimes something rarer.' : 'Two hours away: a few ' + berryPl(B.el) + ' and ' + L.dust + ' stardust.') + ' A little of the world\'s own kind finds more. A little in the party leaves it.</p>' +
      '<div class="btns" style="position:static"><button' + btnAttrs('main', why) + ' data-do="send">Send them off</button></div>';
  }
  openSheet('<h2>Expeditions</h2><p>Littles set off to a world type for a few hours and come home with what they found. Nothing can go wrong while they are away.</p>' + (out ? '<h3>Out exploring</h3><div class="list">' + out + '</div>' : '') + form +
    (back ? '<div class="btns"><button class="btn" data-do="back">Back</button></div>' : ''),
    { back: () => back && back(),
      pick: d => { const i = tripDraft.ids.indexOf(d.id); if (i >= 0) tripDraft.ids.splice(i, 1); else if (tripDraft.ids.length < Math.min(TRIP_LITTLES, S.littles.length - 1)) tripDraft.ids.push(d.id); else toast(tripDraft.ids.length >= TRIP_LITTLES ? 'Up to ' + TRIP_LITTLES + ' littles go on one expedition.' : 'One little always stays in the nest.'); openTrips(back); },
      to: d => { tripDraft.biome = d.b; openTrips(back); }, len: d => { tripDraft.len = d.k; openTrips(back); },
      send: () => { if (tripSend()) openTrips(back); },
      early: d => { const t = S.trips[+d.i]; if (t) { tripHome(t, true); openTrips(back); } } });
}
/* Off they go: out of the nest and the party, into S.trips. */
function tripSend() {
  const ls = tripDraft.ids.map(id => S.littles.find(l => l.id === id)).filter(Boolean);
  if (!ls.length || !tripCan() || S.littles.length - ls.length < 1) return false;
  for (const l of ls) { S.littles.splice(S.littles.indexOf(l), 1); S.party = S.party.filter(x => x !== l.id); if (S.lwish && S.lwish.id === l.id) S.lwish = null; if (S.offer && S.offer.id === l.id) S.offer = null; if (S.gask && S.gask.id === l.id) S.gask = null; }
  partyLittles();
  const L = TRIP_LENS[tripDraft.len], now = Date.now();
  S.trips.push({ to: tripDraft.biome, len: tripDraft.len, at: now, back: now + L.hours * 3600e3, seed: (Math.random() * 2147483646 | 0) + 1, ls });
  const B = BIOMES.find(b => b.id === tripDraft.biome);
  tripDraft.ids = []; sfx('pick'); save(); if (scene === 'home') rebuildHome(); updateHud();
  toast(ls.map(l => l.name).join(' and ') + (ls.length > 1 ? ' set off' : ' sets off') + ' for ' + B.name + '. Home in ' + L.hours + ' hours.', 3600);
  return true;
}
/* What an expedition brings: rolled from its seed, so it is the same whenever it is worked out. */
function tripFinds(t) {
  const r = RNG(t.seed >>> 0 || 1), L = TRIP_LENS[t.len] || TRIP_LENS.short, B = BIOMES.find(b => b.id === t.to) || BIOMES[0];
  let berries = 0; for (const l of t.ls) berries += r.int(L.berries[0], L.berries[1]) + (kindsOf(l).includes(B.el) ? 2 : 0);
  const thing = L.find && r.chance(L.find) ? r.pick(S.maps < 3 ? ['map', 'star', 'tool'] : ['star', 'tool']) : null;
  return { el: B.el, berries, dust: L.dust * t.ls.length, xp: L.xp, thing: thing === 'tool' ? r.pick(Object.keys(TOOLS)) : thing };
}
/* Home: back into the nest (the burrow when the nest is full), with what was found unless called home early. */
function tripHome(t, early) {
  const i = S.trips.indexOf(t); if (i < 0) return; S.trips.splice(i, 1);
  for (const l of t.ls) { if (nestRoom() > 0 || burrowRoom() <= 0) S.littles.push(l); else S.burrow.littles.push(l); }
  const B = BIOMES.find(b => b.id === t.to) || BIOMES[0], names = t.ls.map(l => l.name).join(' and '), lines = [];
  if (early) { save(); if (scene === 'home') rebuildHome(); updateHud(); toast(names + (t.ls.length > 1 ? ' are' : ' is') + ' home early, with nothing found this time.', 3600); return; }
  const f = tripFinds(t);
  S.pantry[f.el] = (S.pantry[f.el] || 0) + f.berries; S.dust += f.dust; const up = gainXp(f.dust);
  for (const l of t.ls) { const b = littleLevel(l.xp || 0); l.xp = (l.xp || 0) + f.xp; credit(l, 'q', f.xp); const a = littleLevel(l.xp); if (a > b) lines.push(l.name + ' reached level ' + a + '.' + grownLine(l, b, a)); }
  let what = '';
  if (f.thing === 'map') { S.maps = Math.min(3, S.maps + 1); S.j.things.map = true; what = 'a map piece'; }
  else if (f.thing === 'star') { S.pantry.star = (S.pantry.star || 0) + 1; S.j.things.star = true; what = 'a starfruit'; }
  else if (f.thing) { S.tools[f.thing] = (S.tools[f.thing] || 0) + 1; S.j.things['tool:' + f.thing] = true; what = 'a ' + TOOLS[f.thing].name.toLowerCase(); }
  if (up) lines.unshift(up);
  S.j.trips = (S.j.trips || 0) + 1; save(); if (scene === 'home') rebuildHome(); updateHud();
  openSheet('<h2>Home from ' + esc(B.name) + '</h2><p>' + esc(names) + (t.ls.length > 1 ? ' are' : ' is') + ' back from exploring, and ' + (t.ls.length > 1 ? 'they have' : 'it has') + ' brought things home.</p><div class="loot"><span><canvas data-ic="berry:' + f.el + '" data-size="26"></canvas>' + f.berries + '</span><span><canvas data-ic="shard" data-size="26"></canvas>' + f.dust + ' stardust</span>' +
    (f.thing ? '<span><canvas data-ic="thing:' + (f.thing === 'map' || f.thing === 'star' ? f.thing : 'tool:' + f.thing) + '" data-size="26"></canvas>' + esc(what.replace(/^a /, 'A ')) + '</span>' : '') + '</div>' +
    (lines.length ? '<ul class="plain" style="margin-top:10px">' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '') + '<div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet });
}
/* Any expedition whose time is up comes home, one at a time, while the nest is in view with nothing open. */
function tripCheck() {
  if (!S || !S.trips || !S.trips.length || scene !== 'home' || !ui.sheet.hidden || home.room) return;
  const t = S.trips.find(x => Date.now() >= x.back); if (t) tripHome(t, false);
}
setInterval(tripCheck, 3000);
function tripsJournal() {
  if (!tripsOpen()) return ''; const n = S.j.trips || 0, out = S.trips.length;
  return '<h3>Expeditions</h3><p class="dim">' + (n ? n + (n === 1 ? ' expedition' : ' expeditions') + ' home safe.' : 'None home yet.') + (out ? ' ' + out + ' out now.' : '') + ' Send littles exploring from Where to?</p>';
}
