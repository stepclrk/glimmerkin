/* ===== Wishes: a small thing the Glimmerkin wants, a few times a day ===== */
const WISHES_PER_DAY = 3;
const wishBond = () => 4 + 3 * petLevel(S.pet.xp);   // bond a granted wish adds: about a third of a level early on
/* Today's wish, rolled once per local day and again after each one granted, up to three a day. */
function ensureWish() {
  const day = localDay(), w = S.wish;
  if (w && w.day === day) return w;
  S.wish = newWish(day, 0, null); return S.wish;
}
function newWish(day, n, prev) {
  const r = RNG((day * 613 + n * 97 + S.pet.seed) >>> 0), opts = [];
  const stocked = ELS.filter(e => S.pantry[e] > 0);
  opts.push({ k: 'eat', a: stocked.length ? r.pick(stocked) : r.pick(ELS), need: 1 });
  if (S.portals && S.portals.list && S.portals.list.length) opts.push({ k: 'visit', a: r.pick(S.portals.list).biome, need: 1 });
  const toys = Object.keys(TOYS).filter(t => S.toys[t]); if (toys.length) opts.push({ k: 'play', a: r.pick(toys), need: 1 });
  if (S.littles.length >= 2) opts.push({ k: 'take', a: r.pick(S.littles).id, need: 1 });
  opts.push({ k: 'cuddle', a: '', need: 24 });
  const pool = opts.filter(o => o.k !== prev); const o = r.pick(pool.length ? pool : opts);
  return { day, n, k: o.k, a: o.a, got: 0, need: o.need, done: false };
}
function wishText(w) {
  if (w.k === 'eat') return 'a ' + BERRY[w.a] + ' to eat';
  if (w.k === 'visit') return 'a trip to ' + (BIOMES.find(b => b.id === w.a) || BIOMES[0]).name;
  if (w.k === 'play') return 'a game with the ' + TOYS[w.a].name.toLowerCase();
  if (w.k === 'take') { const l = petById(w.a); return 'to take ' + (l ? l.name : 'a little') + ' on a quest'; }
  return 'a long cuddle';
}
function wishHow(w) {
  if (w.k === 'eat') return BERRY[w.a] + 's grow in ' + (BIOMES.find(b => b.el === w.a) || BIOMES[0]).name + '. Feed one from the pantry.';
  if (w.k === 'visit') return 'Finish a quest there. A portal to it stays on offer until you do.';
  if (w.k === 'play') return 'Tap the ' + TOYS[w.a].name.toLowerCase() + ' in the nest.';
  if (w.k === 'take') return 'Put it in the party and finish a quest together.';
  return 'Stroke it for a good while.';
}
const wishLive = () => { const w = S.wish; return unlocked('wishes') && w && !w.done && w.day === localDay() && !(w.wait && Date.now() < w.wait) ? w : null; };
/* Something happened that a wish might be about. Returns a line for the quest results when the wish comes true. */
function wishEvent(k, a) {
  const w = wishLive(); if (!w || w.k !== k) return null;
  if (k === 'take' ? !(a || []).includes(w.a) : w.a && w.a !== a) return null;
  w.got++; if (w.got < w.need) return null;
  return grantWish(w, k === 'visit' || k === 'take');
}
function grantWish(w, quiet) {   // quiet: the quest results sheet tells the player instead
  const p = S.pet, bond = wishBond(), what = wishText(w);
  w.done = true; S.j.wishes = (S.j.wishes || 0) + 1; p.joy = clamp(p.joy + 8, 0, 100);
  const up = gainXp(bond); if (scene === 'home' && !quiet) { const H = home; burst(H.cx, H.gy - H.petS * 0.6, 26, 330, { kind: 'heart', v: 150, size: 6, life: 1.1 }); burst(H.cx, H.gy - H.petS * 0.6, 18, 48, { kind: 'star', v: 170, size: 6 }); setMood('happy', 1.4); H.pa.hopV = 300; sfx('win'); }
  if (w.n + 1 < WISHES_PER_DAY) S.wish = Object.assign(newWish(w.day, w.n + 1, w.k), { wait: Date.now() + 90e3 });
  const msg = 'Wish granted: ' + what + '. ' + p.name + '\'s bond deepens.';
  if (scene === 'home' && !quiet && !up) toast(msg, 3600);
  save(); if (scene === 'home') updateHud(); return msg;
}
function drawWishIcon(c, w, x, y) {
  if (w.k === 'eat') drawItem(c, { k: 'berry', el: w.a }, x, y + 2, 62, 0);
  else if (w.k === 'visit') { const B = BIOMES.find(b => b.id === w.a) || BIOMES[0]; glow(c, x, y, 20, B.accent[0], B.accent[1], B.accent[2], 0.6); drawPortal(c, x - 15, y - 15, 30, T, true); }
  else if (w.k === 'play') drawThing(c, 'toy:' + w.a, x, y, 34, T);
  else if (w.k === 'take') { const l = petById(w.a); if (l) drawCreature(c, lookOf(l), x, y + 13, 24, T, { still: true, noShadow: true }); }
  else { c.fillStyle = '#ff6f9c'; for (const [dx, s] of [[-6, 5], [6, 6.5]]) { const hx = x + dx, hy = y - 1; c.beginPath(); c.moveTo(hx, hy + s * 1.3); c.bezierCurveTo(hx - s * 2, hy, hx - s * 0.8, hy - s * 1.5, hx, hy - s * 0.4); c.bezierCurveTo(hx + s * 0.8, hy - s * 1.5, hx + s * 2, hy, hx, hy + s * 1.3); c.fill(); } }
}
function openWish() {
  const w = wishLive(), p = S.pet, total = S.j.wishes || 0;
  const body = w ? '<p>' + esc(p.name) + ' wishes for <b>' + esc(wishText(w)) + '</b>.</p><p class="dim">' + esc(wishHow(w)) + (w.need > 1 ? ' ' + Math.min(w.got, w.need) + ' of ' + w.need + ' so far.' : '') + '</p><p class="dim">Granting it deepens your bond by ' + wishBond() + '. Up to three wishes a day.</p>'
    : S.wish && !S.wish.done && S.wish.day === localDay() ? '<p>' + esc(p.name) + ' is still thinking about what it wants next.</p>' : '<p>' + esc(p.name) + ' has everything it wished for today. New wishes come tomorrow.</p>';
  openSheet('<h2>A wish</h2>' + body + '<p class="dim">Wishes granted so far: ' + total + '.</p><div class="btns"><button class="btn main" data-do="ok">I will see to it</button></div>', { ok: closeSheet });
}

/* ===== Littles: one small wish a day among them, and friends made on quests ===== */
const LWISH_XP = 4, FRIENDS_AT = 5;
function ensureLittleWish() {
  const day = localDay(); if (S.lwish && S.lwish.day === day) return S.lwish;
  S.lwish = null; if (!S.littles.length) return null;
  const r = RNG((day * 389 + S.pet.seed * 7) >>> 0), l = r.pick(S.littles), hb = BIOMES.find(b => b.el === l.kind) || r.pick(BIOMES);
  S.lwish = S.pantry[l.kind] > 0 && r.chance(0.4) ? { day, id: l.id, k: 'treat', a: l.kind, done: false } : { day, id: l.id, k: 'visit', a: hb.id, done: false };
  return S.lwish;
}
const littleWishLive = () => { const w = S.lwish; return unlocked('treats') && w && !w.done && w.day === localDay() && petById(w.id) ? w : null; };
function littleWishText(w) { return w.k === 'treat' ? (/^[AEIOU]/.test(BERRY[w.a]) ? 'an ' : 'a ') + BERRY[w.a] + ' as a treat' : 'a trip to ' + (BIOMES.find(b => b.id === w.a) || BIOMES[0]).name; }
function littleWishHow(w, l) { return w.k === 'treat' ? 'Open Feed and drag one onto ' + l.name + '.' : 'Finish a quest there with ' + l.name + ' in the party. A portal to it stays on offer until you do.'; }
/* Something happened that the little's wish might be about. Returns a line for the quest results when it comes true. */
function littleWishEvent(k, ids, a) {
  const w = littleWishLive(); if (!w || w.k !== k || w.a !== a || !ids.includes(w.id)) return null;
  const l = petById(w.id), b = littleLevel(l.xp || 0); w.done = true; l.xp = (l.xp || 0) + LWISH_XP; credit(l, 'p', LWISH_XP); S.j.lwishes = (S.j.lwishes || 0) + 1;
  const f = scene === 'home' && litOf(l.id); if (f) { f.moodT = 2; burst(f.x, f.y - home.baseS * 0.3, 16, 330, { kind: 'heart', v: 120, size: 5, life: 1 }); }
  const a2 = littleLevel(l.xp), msg = l.name + '\'s wish came true: ' + littleWishText(w) + '. It gains ' + LWISH_XP + ' experience' + (a2 > b ? ' and reached level ' + a2 + '.' : '.') + grownLine(l, b, a2);
  if (f && a2 >= GROWN_AT && b < GROWN_AT) f.L = lookOf(l);
  save(); return msg;
}
function openLittleWish() {
  const w = littleWishLive(); if (!w) return; const l = petById(w.id);
  openSheet('<h2>' + esc(l.name) + ' has a wish</h2><div class="card"><canvas data-ic="little:' + l.id + '" data-size="60"></canvas><div class="tx"><strong>' + esc(littleWishText(w)) + '</strong><small>' + esc(littleWishHow(w, l)) + '</small></div></div><p class="dim">Granting it gives ' + esc(l.name) + ' ' + LWISH_XP + ' experience. One little has a wish each day.</p><div class="btns"><button class="btn main" data-do="ok">I will see to it</button></div>', { ok: closeSheet });
}
function drawLittleWish(c, H, bs) {
  H.lbubble = null; const w = littleWishLive(), f = w && litOf(w.id); if (!f || H.carry && H.carry.id === f.l.id || S.pet.asleep) return;
  if (!bubbleTurn('lwish', f.x + bs * 0.16, f.y - bs * 0.5)) return;   // one bubble at a time (4.3.12)
  const x = f.x + bs * 0.24, y = f.y - bs * 0.6 + Math.sin(T * 2.4) * 2, r = bs * 0.11; H.lbubble = { x, y };
  c.fillStyle = 'rgba(245,240,255,.95)'; c.beginPath(); c.arc(x - r * 0.9, y + r * 1.15, r * 0.22, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  if (w.k === 'treat') drawItem(c, { k: 'berry', el: w.a }, x, y + 1, r * 3, 0);
  else { const B = BIOMES.find(b => b.id === w.a) || BIOMES[0]; glow(c, x, y, r * 1.2, B.accent[0], B.accent[1], B.accent[2], 0.5); drawPortal(c, x - r * 0.7, y - r * 0.7, r * 1.4, T, true); }
}
/* Friends: two littles who finish five quests together become friends, and sit together in the nest. */
const pairKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const areFriends = (a, b) => (S.friends[pairKey(a, b)] || 0) >= FRIENDS_AT;
function friendsAfter(ids) {
  const lines = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = pairKey(ids[i], ids[j]); S.friends[k] = (S.friends[k] || 0) + 1; if (S.friends[k] === FRIENDS_AT) { const a = petById(ids[i]), b = petById(ids[j]); lines.push(a.name + ' and ' + b.name + ' are friends now. They sit together in the nest.', friendEgg(a, b)); } }
  return lines;
}
/* New friends leave an egg that hatches a little of their two kinds: a twin when their kinds differ. */
const FRIEND_DUST = 25;   // when the nest is full, as a found egg turns to stardust
function friendEgg(a, b) {
  if (eggRoom() <= 0) { S.dust += FRIEND_DUST; return fullLine() + ', so they bring you ' + FRIEND_DUST + ' stardust instead of an egg.'; }
  const kinds = a.kind === b.kind ? [a.kind] : [a.kind, b.kind], hue = (KINDS[kinds[0]].hue[0] + KINDS[kinds[kinds.length - 1]].hue[1]) / 2;
  const went = keepEgg({ hue: Math.round(hue), seed: (Math.random() * 2147483646) | 0, warm: 0, twin: kinds.length > 1, kinds, from: [a.name, b.name], pair: pairKey(a.id, b.id) });
  S.j.feggs = (S.j.feggs || 0) + 1;
  return 'They leave an egg ' + (went === 'burrow' ? 'in the burrow, as the nest is full' : 'in the cradle') + '. It will hatch ' + (kinds.length > 1 ? 'a twin ' + KINDS[kinds[0]].label + ' and ' + KINDS[kinds[1]].label + ' little.' : (/^[AEIOU]/.test(KINDS[kinds[0]].species) ? 'an ' : 'a ') + KINDS[kinds[0]].species + '.');
}
/* Who a little can be friends with: the littles in the nest and in the burrow. A little away on an adventure is not counted. */
const homeLittles = () => S.burrow ? S.littles.concat(S.burrow.littles) : S.littles;
const questsTogether = (a, b) => S.friends[pairKey(a, b)] || 0;
function friendsOf(id) { return homeLittles().filter(l => l.id !== id && areFriends(id, l.id)); }
/* Littles a little has finished a quest with but is not yet friends with, closest to friendship first. */
function nearFriendsOf(id) { return homeLittles().filter(l => l.id !== id && questsTogether(id, l.id) > 0 && !areFriends(id, l.id)).sort((a, b) => questsTogether(id, b.id) - questsTogether(id, a.id)); }
/* Five hearts, one filled for each quest finished together. */
const heartsRow = n => '<span class="hearts" role="img" aria-label="' + Math.min(n, FRIENDS_AT) + ' of ' + FRIENDS_AT + ' quests together">' + Array.from({ length: FRIENDS_AT }, (_, i) => '<canvas data-ic="heart:' + (i < n ? 1 : 0) + '" data-size="15"></canvas>').join('') + '</span>';
const questsLeft = n => FRIENDS_AT - n === 1 ? 'one more quest' : (FRIENDS_AT - n) + ' more quests';
/* Under the party in Where to?: who in it is friends already, and how far each other pair has to go. */
function partyFriends() {
  const ls = partyLittles(); if (ls.length < 2) return '';
  const pairs = []; for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) pairs.push([ls[i], ls[j], questsTogether(ls[i].id, ls[j].id)]);
  const fr = pairs.filter(p => p[2] >= FRIENDS_AT), near = pairs.filter(p => p[2] < FRIENDS_AT).sort((a, b) => b[2] - a[2]);
  return '<div class="card fbox"><div class="fhead"><canvas data-ic="heart:1" data-size="18"></canvas><strong>Friends in this party</strong></div>' +
    fr.map(([a, b]) => '<small>' + esc(a.name) + ' and ' + esc(b.name) + ' are friends.</small>').join('') +
    near.map(([a, b, n]) => '<small>' + heartsRow(n) + ' ' + esc(a.name) + ' and ' + esc(b.name) + ': friends after ' + questsLeft(n) + ' together.</small>').join('') + '</div>';
}
/* What became of a pair's egg, as far as the save knows: an egg laid before eggs kept their pair says nothing. */
function pairEggLine(k) {
  const kid = homeLittles().find(l => l.pair === k), gone = !kid && (S.away || []).find(a => a.pair === k);
  if (kid) return 'Their egg hatched ' + kid.name + '.';
  if (gone) return 'Their egg hatched ' + gone.name + ', who is off on an adventure.';
  if (S.eggs.some(e => e.pair === k)) return 'Their egg is waiting in the nest.';
  if (S.burrow && S.burrow.eggs.some(e => e.pair === k)) return 'Their egg is waiting in the burrow.';
  return '';
}
/* The journal's Friends page: every pair of friends, then every pair on the way, closest first. */
function openFriends() {
  const ls = homeLittles(), down = l => petById(l.id) ? 0 : 1, fr = [], near = [];
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    let a = ls[i], b = ls[j]; const n = questsTogether(a.id, b.id); if (!n) continue;
    if (down(a) > down(b)) [a, b] = [b, a];   // a little in the nest is named first
    (n >= FRIENDS_AT ? fr : near).push([a, b, n]);
  }
  fr.sort((x, y) => y[2] - x[2]); near.sort((x, y) => y[2] - x[2]);
  const two = (a, b, full) => '<span class="duo"><canvas data-ic="little:' + a.id + '" data-size="44"></canvas><canvas data-ic="heart:' + (full ? 1 : 0) + '" data-size="20"></canvas><canvas data-ic="little:' + b.id + '" data-size="44"></canvas></span><span class="tx"><strong>' + esc(a.name) + ' and ' + esc(b.name) + '</strong>';
  const burrowed = b => down(b) ? ' · ' + esc(b.name) + ' lives in the burrow' : '';
  let h = '<h2>Friends</h2><p class="dim">Littles who finish five quests together become friends. ' + (fr.length ? (fr.length === 1 ? 'One pair of friends so far.' : fr.length + ' pairs of friends so far.') : 'No friends yet.') + '</p>';
  if (fr.length) h += '<div class="list">' + fr.map(([a, b, n]) => { const egg = pairEggLine(pairKey(a.id, b.id)); return '<div class="card">' + two(a, b, true) + '<small>' + n + ' quests together' + burrowed(b) + '</small>' + (egg ? '<small>' + esc(egg) + '</small>' : '') + '</span></div>'; }).join('') + '</div>';
  if (near.length) h += '<h3>On the way</h3><div class="list">' + near.map(([a, b, n]) => '<div class="card">' + two(a, b, false) + '<small>' + heartsRow(n) + '</small><small>Friends after ' + questsLeft(n) + ' together' + burrowed(b) + '</small></span></div>').join('') + '</div>';
  else if (!fr.length) h += '<p class="dim">Take two littles on a quest together and they start to get to know each other.</p>';
  openSheet(h + '<div class="btns"><button class="btn main" data-do="back">Back to the journal</button></div>', { back: openJournal });
}
/* On a little's sheet: its friends, then the littles it is getting to know. Friends in the nest open their own sheet. */
function friendsSection(id) {
  const fr = friendsOf(id), near = nearFriendsOf(id);
  let h = '<h3>Friends' + (fr.length ? ' · ' + fr.length : '') + '</h3>';
  if (fr.length) h += '<div class="party">' + fr.map(f => { const up = !!petById(f.id), body = '<canvas class="hrt" data-ic="heart:1" data-size="16"></canvas><canvas data-ic="little:' + f.id + '" data-size="44"></canvas>' + esc(f.name) + (up ? '' : '<small>In the burrow</small>'); return up ? '<button class="pick in" data-do="friend" data-id="' + f.id + '">' + body + '</button>' : '<div class="pick in">' + body + '</div>'; }).join('') + '</div>';
  else h += '<p class="dim">No friends yet. Littles who finish five quests together become friends.</p>';
  if (near.length) h += '<h3>Getting to know</h3>' + '<div class="list">' + near.map(f => { const n = questsTogether(id, f.id); return '<div class="card"><canvas data-ic="little:' + f.id + '" data-size="44"></canvas><span class="tx"><strong>' + esc(f.name) + '</strong><small>' + heartsRow(n) + '</small><small>Friends after ' + questsLeft(n) + ' together.</small></span></div>'; }).join('') + '</div>';
  return h;
}
