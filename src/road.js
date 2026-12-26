/* ===== The long road (4.4.33): world after world, sparks carried on, a camp and a gift between each ===== */
// A run of ordinary worlds, one after another, for as long as the party can keep going. Sparks are not refilled
// between worlds: what each little has left goes on, with ROAD_TOPUP more. At a camp between worlds the player picks
// one gift of three. Heading home ends the walk at any time and keeps everything; nothing at home is ever lost. Like a
// quest, a walk in progress is not kept if the page is closed: only the record (S.road) is saved.
const ROAD_TOPUP = 2;   // sparks each little gets back between worlds
const ROAD_STEP = 4;    // stardust for world N of a walk: N times this, on top of what the world itself pays
const ROAD_BEST = 20;   // stardust for a walk that goes further than any before
const ROAD_SIZES = ['nook', 'vale', 'realm'];
let ROAD = null;
const roadOpen = () => unlocked('road');
const roadSize = d => d <= 2 ? 0 : d <= 5 ? 1 : 2;   // two nooks, three vales, then realms

/* The gifts a camp can offer. Each takes the walk in hand when chosen; `ok` leaves out one that would do nothing. */
const ROAD_BOONS = {
  snack: { icon: 'berry:bloom', name: 'Berry snack', text: () => 'Every little starts the next world with 2 more sparks.', take: R => { R.next.extra += 2; } },
  lantern: { icon: 'thing:tool:lantern', name: 'Bigger lanterns', text: () => 'Every little can carry one more spark for the rest of the road, and starts the next world with it.', ok: R => R.cap < 2, take: R => { R.cap++; R.next.extra += 1; } },
  horn: { icon: 'kin', name: 'Rally horn', text: () => 'One Rally in the next world, whatever the Belly: a spark for every little.', take: R => { R.next.rally = true; } },
  courage: { icon: R => 'kind:' + R.kind, name: R => KINDS[R.kind].species + ' courage', text: R => 'Every ' + KINDS[R.kind].species + ' in the party starts the next world with 3 more sparks.', take: R => { R.next.kinds[R.kind] = (R.next.kinds[R.kind] || 0) + 3; } },
  purse: { icon: 'shard', name: 'Stardust purse', text: () => '25 stardust, yours however the road goes.', take: R => { R.purse += 25; } },
  short: { icon: 'thing:map', name: 'A short way', text: () => 'The next world is one size smaller.', ok: R => roadSize(R.worlds + 1) > 0, take: R => { R.next.small = true; } },
  pace: { icon: 'paw', name: 'Steady pace', text: () => 'From now on every little gets ' + (ROAD_TOPUP + 1) + ' sparks back between worlds, not ' + ROAD_TOPUP + '.', ok: R => R.topup === ROAD_TOPUP, take: R => { R.topup++; } }
};
const boonVal = (v, R) => typeof v === 'function' ? v(R) : v;

/* The world at step d of the walk: from the walk's own numbers, so two walks never match. */
function roadPortal(d) {
  const R = ROAD, r = RNG(((R.seed + d * 7919) % 2147483646 + 1) >>> 0);
  const pool = BIOMES.filter(b => b.id !== R.last), B = r.pick(pool.length ? pool : BIOMES), seed = r.int(1, 2147483646);
  const i = Math.max(0, roadSize(d) - (R.next.small ? 1 : 0)), shape = i > 0 && unlocked('shapes') ? rollShape(seed) : null;
  return Object.assign({ seed, biome: B.id, size: ROAD_SIZES[i], name: worldName(r, B), road: d }, shape ? { shape } : {});
}
function roadBegin() {
  ROAD = { seed: (Math.random() * 2147483646 | 0) + 1, worlds: 0, sp: {}, max: {}, cap: 0, topup: ROAD_TOPUP, next: { extra: 0, kinds: {}, rally: false, small: false }, dust: 0, purse: 0, berries: {}, lines: [], last: null };
  startQuest(roadPortal(1));
  if (!Q || !Q.road) ROAD = null;   // could not set out
}
/* Called by startQuest as a world of the road begins: sparks as they were left, plus what comes back between worlds. */
function roadLeg(q, portal) {
  const R = ROAD, n = R.next; q.road = portal.road; R.last = portal.biome;
  if (portal.road === 1) q.lits.forEach(f => { R.max[f.l.id] = f.max; });
  else {
    q.full = false;
    for (const f of q.lits) {
      f.max = (R.max[f.l.id] || maxSparks(f.l)) + R.cap;
      const add = R.topup + n.extra + f.kinds.reduce((a, k) => a + (n.kinds[k] || 0), 0);
      f.sp = Math.min(f.max, (R.sp[f.l.id] || 0) + add);
    }
    q.rally = !!n.rally; q.rallyWhy = n.rally ? '' : 'No Rally on this stretch of the road. A Rally horn from a camp gives one.';
  }
  R.next = { extra: 0, kinds: {}, rally: false, small: false };
}
function roadHello(q) {
  const n = q.lits.reduce((a, f) => a + f.sp, 0);
  if (q.road === 1) toast('The long road begins. Sparks are not refilled between worlds, so spend them with care.', 4200);
  else toast('World ' + q.road + ' of the long road. Your littles carry ' + n + (n === 1 ? ' spark' : ' sparks') + ' between them.', 3600);
}
/* The hint at the top when nobody has a spark left and no Rally is waiting. */
function roadHint(q) {
  if (q.rally || q.lits.some(f => f.sp > 0)) return '';
  return 'Out of sparks. Find a way round, or Leave to head home with what the road has given.';
}
function roadLeave() {
  const R = ROAD, have = R.dust + R.purse;
  openSheet('<h2>Head home?</h2><p>' + (R.worlds ? 'You have walked ' + R.worlds + (R.worlds === 1 ? ' world' : ' worlds') + ' of the long road. You keep everything it has given, ' + have + ' stardust so far, and half the stardust found in this world.' : 'You keep what you found in this world, and half its stardust.') + ' The road ends here.</p><div class="btns"><button class="btn" data-do="stay">Stay</button><button class="btn main" data-do="go">Head home</button></div>', { stay: closeSheet, go: () => { closeSheet(); finishQuest(false); } });
}
/* A world of the road is finished (success) or left (not). */
function roadFinish(success) {
  const q = Q, R = ROAD;
  if (!success) { roadEnd(q, true); return; }
  const dust = q.loot.dust + q.loot.shards * 3 + 15 + ROAD_STEP * q.road + (q.potDust || 0);
  R.dust += dust; R.worlds = q.road;
  for (const k in q.loot.berries) { S.pantry[k] = (S.pantry[k] || 0) + q.loot.berries[k]; R.berries[k] = (R.berries[k] || 0) + q.loot.berries[k]; }
  roadXp(q, 3);
  q.lits.forEach(f => { R.sp[f.l.id] = f.sp; });
  S.road.worlds++;
  save(); openCamp(q);
}
function roadXp(q, base) {
  for (const f of q.lits) {
    const b = littleLevel(f.l.xp || 0), m0 = maxSparks(f.l); f.l.xp = (f.l.xp || 0) + base + f.acts; credit(f.l, 'q', base + f.acts);
    const a = littleLevel(f.l.xp); if (a > b) ROAD.lines.push(f.l.name + ' reached level ' + a + (maxSparks(f.l) > m0 ? ' and will carry one more spark on the next walk.' : '.') + grownLine(f.l, b, a));
  }
}
/* Three gifts for the next stretch, rolled from the walk's numbers. */
function roadBoons() {
  const R = ROAD, r = RNG(((R.seed ^ (R.worlds * 0x9e3779b1)) >>> 0) || 1), kinds = [...new Set(Q.lits.flatMap(f => f.kinds))];
  R.kind = r.pick(kinds);
  return r.shuffle(Object.keys(ROAD_BOONS).filter(id => !ROAD_BOONS[id].ok || ROAD_BOONS[id].ok(R))).slice(0, 3);
}
function openCamp(q) {
  const R = ROAD, ids = roadBoons(), next = ROAD_SIZES[Math.max(0, roadSize(R.worlds + 1))];
  const lits = q.lits.map(f => '<div class="card"><canvas data-ic="little:' + f.l.id + '" data-size="36"></canvas><div class="tx"><strong>' + esc(f.l.name) + '</strong><small>' + f.sp + ' of ' + f.max + ' sparks left</small></div></div>').join('');
  const boons = ids.map(id => { const b = ROAD_BOONS[id]; return '<button class="card" data-do="boon" data-id="' + id + '"><canvas data-ic="' + boonVal(b.icon, R) + '" data-size="44"></canvas><span class="tx"><strong>' + esc(boonVal(b.name, R)) + '</strong><small>' + esc(b.text(R)) + '</small></span></button>'; }).join('');
  openSheet('<h2>Camp after world ' + R.worlds + '</h2><p>The party rests by a small fire. Sparks carry on, and each little gets ' + R.topup + ' more at the next world, a ' + SIZES[next].label.toLowerCase() + '.</p><div class="list">' + lits + '</div>' +
    '<h3>Choose a gift for the road</h3><div class="list">' + boons + '</div><p class="dim" style="margin-top:10px">So far: ' + (R.dust + R.purse) + ' stardust. ' + (S.road.best ? 'Your best walk: ' + S.road.best + (S.road.best === 1 ? ' world.' : ' worlds.') : 'Your first walk.') + '</p>' +
    '<div class="btns"><button class="btn" data-do="home">Head home</button></div>',
    { boon: d => { const b = ROAD_BOONS[d.id]; if (!b || ROAD !== R) return; b.take(R); delete ui.sheet.dataset.lock; closeSheet(); sfx('grow'); startQuest(roadPortal(R.worlds + 1)); },
      home: () => { delete ui.sheet.dataset.lock; closeSheet(); roadEnd(q, false); } });
  ui.sheet.dataset.lock = '1'; const x = ui.sheet.querySelector('.shx'); if (x) x.hidden = true;   // a choice that has to be made
}
/* The walk ends: at a camp, or by leaving a world part way. */
function roadEnd(q, left) {
  const R = ROAD, p = S.pet, lines = R.lines.slice(); let dust = R.dust + R.purse;
  if (left && q) {
    dust += Math.floor((q.loot.dust + q.loot.shards * 3) / 2);
    for (const k in q.loot.berries) { S.pantry[k] = (S.pantry[k] || 0) + q.loot.berries[k]; R.berries[k] = (R.berries[k] || 0) + q.loot.berries[k]; }
    roadXp(q, 1); lines.push(...R.lines.slice(lines.length));
  }
  const w = R.worlds, best0 = S.road.best;
  if (w > best0) { S.road.best = w; if (best0 > 0) { dust += ROAD_BEST; lines.unshift('Further than ever before: ' + w + (w === 1 ? ' world' : ' worlds') + ', ' + ROAD_BEST + ' stardust more.'); } }
  if (R.purse) lines.push('The stardust purse: ' + R.purse + ' stardust.');
  S.road.runs++;
  if (w) p.joy = clamp(p.joy + 12, 0, 100); p.belly = clamp(p.belly - 10, 0, 100);
  ROAD = null; Q = null; scene = 'home'; closeSheet(); setSceneUI(); rebuildHome();
  if (pendingRemote) { adopt(pendingRemote); return; }
  S.dust += dust; const up = gainXp(dust); if (up) lines.unshift(up);
  save(); updateHud();
  const berries = Object.entries(R.berries).map(([k, n]) => '<span><canvas data-ic="berry:' + k + '" data-size="26"></canvas>' + n + '</span>').join('');
  openSheet('<h2>Home from the long road</h2><p>' + (w ? esc(p.name) + ' and the party walked ' + w + (w === 1 ? ' world' : ' worlds') + (left ? ' and turned for home in the next.' : ' and came home from the camp.') : 'You turned for home in the first world.') + '</p><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + dust + ' stardust</span>' + berries + '</div>' +
    (lines.length ? '<ul class="plain" style="margin-top:10px">' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '') + '<p class="dim">Best walk: ' + S.road.best + (S.road.best === 1 ? ' world.' : ' worlds.') + '</p><div class="btns"><button class="btn main" data-do="ok">Back to the nest</button></div>', { ok: closeSheet });
}

/* Where to?'s tile, and the sheet that sets out. */
function roadTile() { const b = S.road.best; return placeTile('road', 'thing:map', 'The long road', b ? 'Best: ' + b + (b === 1 ? ' world' : ' worlds') : 'Not walked yet'); }
function openRoad(back) {
  const p = S.pet, ls = partyLittles(), R = S.road;
  const why = !ls.length ? 'Take at least one little along: choose them in Where to?' : p.rest < TRAVEL_REST ? p.name + ' needs ' + TRAVEL_REST + ' Rest to set out. Rest is ' + Math.floor(p.rest) + '.' : '';
  openSheet('<h2>The long road</h2><p>World after world, for as long as your party can keep going. Sparks are not refilled: what each little has left goes on to the next world, with ' + ROAD_TOPUP + ' more. At a camp between worlds you choose one gift for the road.</p>' +
    '<p>Head home whenever you like. You keep everything you found and the stardust for every world walked, more the further you go. Nothing at home is ever lost.</p>' +
    '<div class="jstat"><div><b>' + R.best + '</b><small>best walk</small></div><div><b>' + R.runs + '</b><small>' + (R.runs === 1 ? 'walk' : 'walks') + '</small></div><div><b>' + R.worlds + '</b><small>worlds walked</small></div></div>' +
    '<h3>Party</h3><div class="party strip">' + ls.map(l => '<span class="pick in"><canvas data-ic="little:' + l.id + '" data-size="44"></canvas>' + esc(l.name) + '</span>').join('') + '</div>' +
    '<p class="dim">Change the party in Where to? Setting out costs ' + TRAVEL_REST + ' Rest, once for the whole road.</p>' +
    '<div class="btns">' + (back ? '<button class="btn" data-do="back">Back</button>' : '') + '<button' + btnAttrs('main', why) + ' data-do="go">Set out</button></div>',
    { back: () => back && back(), go: () => { closeSheet(); if (p.asleep && p.rest >= TRAVEL_REST) { p.asleep = false; updateHud(); } roadBegin(); } });
}
function roadJournal() {
  if (!roadOpen()) return ''; const R = S.road;
  return '<h3>The long road</h3><p class="dim">' + (R.runs ? 'Best walk: ' + R.best + (R.best === 1 ? ' world' : ' worlds') + '. ' + R.runs + (R.runs === 1 ? ' walk, ' : ' walks, ') + R.worlds + (R.worlds === 1 ? ' world' : ' worlds') + ' in all.' : 'Not walked yet. Set out from Where to?') + '</p>';
}
