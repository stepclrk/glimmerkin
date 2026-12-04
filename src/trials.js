/* ===== Trials (section 4.4.17): a small sealed room behind a stone arch, off the way =====
   A trial can be failed, but never the quest: three tries, each showing what was right, and a trial that seals is
   sealed for that world only. Nothing is lost by it. A won trial gives a badge and stardust. Each world type will have
   a trial of its own (TRIALS in src/core.js); the rune lock, in Stonesong, is the first. */
const TRIAL_DUST = 15;   // stardust for a won trial
const TRIAL_CAPE = 10;   // trials won for the trial cape
// the rare seed a won trial gives: a cross of its world type's kind with another, chosen from numbers of the world's own
function trialSeed(w, id) { const el = (BIOMES.find(b => b.id === TRIALS[id].biome) || BIOMES[0]).el, r = RNG((w.seed ^ 0x5eed5) >>> 0); return flowerId(el, r.pick(ELS.filter(e => e !== el))); }
const RUNE_ORD = ['first', 'second', 'third'];
const runeName = k => KINDS[k].label;
function runeClue(c) {
  if (c.t === 'pos') return 'The ' + RUNE_ORD[c.i] + ' rune is ' + runeName(c.k) + '.';
  if (c.t === 'notpos') return runeName(c.k) + ' is in the lock, but not ' + RUNE_ORD[c.i] + '.';
  if (c.t === 'next') return runeName(c.b) + ' comes straight after ' + runeName(c.a) + '.';
  if (c.t === 'before') return runeName(c.a) + ' comes somewhere before ' + runeName(c.b) + '.';
  if (c.t === 'in') return runeName(c.a) + ' and ' + runeName(c.b) + ' are both in the lock.';
  return 'Neither ' + runeName(c.a) + ' nor ' + runeName(c.b) + ' is in the lock.';
}
const trialsOpen = () => unlocked('trials');
function trialOf(q) { const w = q.world; return w.trial ? w.cells[w.trial.y * w.W + w.trial.x].trial : null; }
// stepping onto a carved stone reads its clue
function trialStep(q, k) {
  const c = q.world.cells[k], T = trialOf(q); if (!c.rune || !T || T.id !== 'rune') return;
  T.found = T.found || []; const first = !T.found.includes(c.rune); if (first) T.found.push(c.rune);
  toast('A carved stone: ' + runeClue(T.clues[c.rune - 1]) + (first ? ' (' + T.found.length + ' of 3 found)' : ''), 5200); if (first) sfx('tinkle');
}
const runeSlot = (k, mark, attrs) => '<span class="rslot' + (k ? ' f' : '') + '"' + (attrs || '') + '>' + (k ? '<canvas data-ic="kind:' + k + '" data-size="38"></canvas>' : '') + (mark ? '<i class="rmk ' + mark + '"></i>' : '') + '</span>';
function triesDots(T) { let s = '<div class="rtries">'; for (let i = 0; i < TRIAL_TRIES; i++) s += '<b' + (i < TRIAL_TRIES - T.tries ? '' : ' class="u"') + '></b>'; return s + '</div>'; }
function openTrial(k, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), T = w.cells[k].trial, reach = nearIn(w, prev || flood(w, q.px, q.py, q), x, y) >= 0;
  if (T.done) { toast(TRIALS[T.id].name + ' is won. Its arch stands open.'); return; }
  if (T.sealed) { toast(TRIALS[T.id].name + ' is sealed in this world. The next world may have a trial of its own.', 3600); return; }
  ({ rune: openRune, potion: openPotion, mirror: openMirror, pools: openPools, song: openSong, boulder: openBoulder })[T.id](k, prev, reach);
}
// a trial's sheet drawn again in place keeps where it was scrolled to
let trialShown = -1;
function trialSheet(k, h, handlers) { const y = !ui.sheet.hidden && trialShown === k ? ui.sheet.scrollTop : 0; openSheet(h, handlers, () => { trialShown = -1; }); trialShown = k; ui.sheet.scrollTop = y; }
const trialLeft = T => { const n = TRIAL_TRIES - T.tries; return triesDots(T) + '<p class="dim" style="text-align:center;margin:0 0 6px">' + n + (n === 1 ? ' try left' : ' tries left') + '</p>'; };
// a try made: counted, and the trial won, sealed or still open (in which case its sheet opens again)
function trialTried(k, ok, winBody, sealBody, reopen) {
  const q = Q, T = q.world.cells[k].trial, [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  if (!T.tries) S.j.trials.tried++;
  T.tries++; q.acted = true;
  if (ok) {
    T.done = true; S.j.trials.won++; S.j.trials.kinds[T.id] = (S.j.trials.kinds[T.id] || 0) + 1; q.loot.dust += TRIAL_DUST;
    const seed = trialSeed(q.world, T.id); ensureGarden().seeds[seed] = (ensureGarden().seeds[seed] || 0) + 1; S.j.trials.seeds = (S.j.trials.seeds || 0) + 1;
    const cape = S.j.trials.won >= TRIAL_CAPE && !S.wardrobe.includes('cape'); if (cape) giveThing('wear:cape');
    for (let i = 0; i < 3; i++) burst(mx, my, 12, i * 120 + 40, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); updateQuestHud(); save();
    openSheet('<h2>' + esc(TRIALS[T.id].name) + ' opens</h2>' + winBody() + '<div class="card"><canvas data-ic="trial:' + T.id + ':won" data-size="56"></canvas><div class="tx"><strong>A trial badge</strong><small>Worked out in ' + T.tries + (T.tries === 1 ? ' try' : ' tries') + '. Your badges are in the journal.</small></div></div><div class="card"><canvas data-ic="flower:' + seed + '" data-size="56"></canvas><div class="tx"><strong>A rare seed: ' + esc(FLOWERS[seed].name) + '</strong><small>A seed that otherwise only comes from crossing flowers. It is waiting in the garden.</small></div></div>' + (cape ? '<div class="card"><canvas data-ic="thing:wear:cape" data-size="56"></canvas><div class="tx"><strong>The trial cape</strong><small>For winning ' + TRIAL_CAPE + ' trials. It is in the wardrobe.</small></div></div>' : '') + '<div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + TRIAL_DUST + ' stardust</span></div><div class="btns"><button class="btn main" data-do="x">Carry on</button></div>', { x: closeSheet });
    return;
  }
  if (T.tries >= TRIAL_TRIES) {
    T.sealed = true; sfx('no'); updateQuestHud(); save();
    openSheet('<h2>' + esc(TRIALS[T.id].name) + ' is sealed</h2>' + sealBody() + '<p>Nothing is lost. Your quest carries on, and the next world may have a trial of its own.</p><p class="dim">Trials tried: ' + S.j.trials.tried + ' · badges won: ' + S.j.trials.won + '</p><div class="btns"><button class="btn main" data-do="x">Carry on</button></div>', { x: closeSheet });
    return;
  }
  sfx('no'); save(); reopen();
}

/* The rune lock (Stonesong) */
function openRune(k, prev, reach) {
  const q = Q, T = q.world.cells[k].trial, found = (T.found || []).slice().sort();
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Set three runes, each a little\'s kind, in the right order. The carved stones around this world tell you how.</p>' + trialLeft(T);
  T.past.forEach((p, i) => { h += '<div class="rrow"><span class="n">Try ' + (i + 1) + '</span>' + p.try.map((r, j) => runeSlot(r, p.marks[j])).join('') + '</div>'; });
  if (T.past.length) h += '<div class="rlegend"><span><i class="rmk ok"></i>Right place</span><span><i class="rmk near"></i>In the lock, wrong place</span><span><i class="rmk no"></i>Not in it</span></div>';
  h += '<div class="rrow"><span class="n">Try ' + (T.tries + 1) + '</span>' + [0, 1, 2].map(i => runeSlot(T.sel[i], '', T.sel[i] ? ' data-do="un" data-i="' + i + '" role="button" aria-label="Take out ' + runeName(T.sel[i]) + '"' : '')).join('') + '</div>';
  h += '<div class="rpick">' + RUNE_KINDS.map(r => '<button class="rslot f" data-do="pick" data-k="' + r + '"' + (T.sel.includes(r) || T.sel.length >= 3 ? ' disabled' : '') + ' aria-label="' + runeName(r) + '"><canvas data-ic="kind:' + r + '" data-size="38"></canvas></button>').join('') + '</div>';
  h += '<h3>Carved stones · ' + found.length + ' of 3 found</h3>' + (found.length ? '<ul class="plain">' + found.map(n => '<li>' + esc(runeClue(T.clues[n - 1])) + '</li>').join('') + '</ul>' : '<p class="dim">None found yet. They lie on the ground around this world: step on one to read it.</p>');
  h += '<p class="dim">' + (reach ? 'If the lock seals, nothing is lost: the quest carries on.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="x">Leave it for now</button><button' + btnAttrs('main', !reach ? 'No way to the arch yet. Clear a way first.' : T.sel.length < 3 ? 'Set three runes first.' : '') + ' data-do="go">Try this order</button></div>';
  trialSheet(k, h, {
    x: closeSheet,
    pick: d => { if (T.sel.length < 3 && !T.sel.includes(d.k)) { T.sel.push(d.k); sfx('pick'); } openTrial(k, prev); },
    un: d => { T.sel.splice(+d.i, 1); openTrial(k, prev); },
    go: () => { if (Q === q) tryRune(k); }
  });
}
function tryRune(k) {
  const T = Q.world.cells[k].trial; if (!T || T.done || T.sealed || T.sel.length !== 3) return;
  const marks = runeMarks(T.ans, T.sel), tried = T.sel.slice(); T.past.push({ try: tried, marks }); T.sel = [];
  trialTried(k, marks.every(m => m === 'ok'),
    () => '<div class="rrow" style="justify-content:center">' + tried.map(r => runeSlot(r, 'ok')).join('') + '</div>',
    () => '<p>Three tries, and the runes did not fall into place. The right order was:</p><div class="rrow" style="justify-content:center">' + T.ans.map(r => runeSlot(r, 'ok')).join('') + '</div>',
    () => openTrial(k));
}

/* The potion pot (Emberfall). The mix is chosen from the pantry when the pot is first opened, from numbers of its own,
   with one of its berries named by the smell. Berries are used up only by the right mix. */
const potionRgb = mix => 'rgb(' + potionColour(mix).join(',') + ')';
const berrySlot = (el, attrs, n) => '<span class="rslot' + (el ? ' f' : '') + '"' + (attrs || '') + '>' + (el ? '<canvas data-ic="berry:' + el + '" data-size="38"></canvas>' : '') + (n !== undefined ? '<em class="rn">×' + n + '</em>' : '') + '</span>';
function potionSaid(m) { return (m.right === 1 ? '1 of 3 berries is right. ' : m.right + ' of 3 berries are right. ') + (m.warm > 0 ? 'Too warm: it needs something cooler.' : m.warm < 0 ? 'Too cool: it needs something warmer.' : 'The warmth is right.'); }
const POTION_ORDER = 'Warm to cool: ' + BERRY.ember + ', ' + BERRY.glow + ', ' + BERRY.bloom + ', then ' + BERRY.gale + ' and ' + BERRY.stone + ', then ' + BERRY.tide + '.';
function openPotion(k, prev, reach) {
  const q = Q, w = q.world, T = w.cells[k].trial;
  if (!T.ans) {
    const r = RNG((w.seed ^ 0x9071e) >>> 0), ans = potionPick(r, S.pantry);
    if (!ans) { const n = ELS.reduce((t, el) => t + (S.pantry[el] || 0), 0); openSheet('<h2>' + esc(TRIALS[T.id].name) + '</h2><p>The pot takes three berries from your pantry, and you have ' + (n ? 'only ' + n : 'none') + '. Gather berries on your quests and try a pot in another world.</p><div class="btns"><button class="btn main" data-do="x">Leave it</button></div>', { x: closeSheet }); return; }
    T.ans = ans; T.hint = r.pick(ans);
  }
  const used = el => T.sel.filter(b => b === el).length, left = el => (S.pantry[el] || 0) - used(el);
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Three berries from your pantry blend like paints. Match the colour in the steam. It smells of ' + esc(BERRY[T.hint]) + '.</p>';
  h += '<div class="psteam"><span class="pc" style="background:' + potionRgb(T.ans) + '"></span><span>The steam</span></div>' + trialLeft(T);
  T.past.forEach((p, i) => { h += '<div class="rrow prow"><span class="n">Try ' + (i + 1) + '</span>' + p.try.map(el => berrySlot(el)).join('') + '<span class="pc s" style="background:' + potionRgb(p.try) + '"></span><small>' + potionSaid(p.marks) + '</small></div>'; });
  h += '<div class="rrow"><span class="n">Try ' + (T.tries + 1) + '</span>' + [0, 1, 2].map(i => berrySlot(T.sel[i], T.sel[i] ? ' data-do="un" data-i="' + i + '" role="button" aria-label="Take out ' + BERRY[T.sel[i]] + '"' : '')).join('') + (T.sel.length ? '<span class="pc s" style="background:' + potionRgb(T.sel) + '"></span>' : '') + '</div>';
  h += '<div class="rpick">' + ELS.map(el => '<button class="rslot f" data-do="pick" data-k="' + el + '"' + (left(el) <= 0 || T.sel.length >= 3 ? ' disabled' : '') + ' aria-label="' + BERRY[el] + ', ' + left(el) + ' left"><canvas data-ic="berry:' + el + '" data-size="38"></canvas><em class="rn">×' + Math.max(0, left(el)) + '</em></button>').join('') + '</div>';
  h += '<p class="dim">' + POTION_ORDER + '</p><p class="dim">' + (reach ? 'The berries are used up only when the mix is right. If the pot seals, nothing is lost.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="x">Leave it</button><button' + btnAttrs('main', !reach ? 'No way to the arch yet. Clear a way first.' : T.sel.length < 3 ? 'Put three berries in first.' : '') + ' data-do="go">Stir it in</button></div>';
  trialSheet(k, h, {
    x: closeSheet,
    pick: d => { if (T.sel.length < 3 && left(d.k) > 0) { T.sel.push(d.k); sfx('pick'); } openTrial(k, prev); },
    un: d => { T.sel.splice(+d.i, 1); openTrial(k, prev); },
    go: () => { if (Q === q) tryPotion(k); }
  });
}
function tryPotion(k) {
  const T = Q.world.cells[k].trial; if (!T || T.done || T.sealed || T.sel.length !== 3 || !T.ans) return;
  const tried = T.sel.slice().sort((a, b) => ELS.indexOf(a) - ELS.indexOf(b)); T.sel = [];
  if (tried.some(el => (S.pantry[el] || 0) < tried.filter(b => b === el).length)) { toast('Those berries are no longer in the pantry. Pick again.'); openTrial(k); return; }
  const marks = potionMarks(T.ans, tried), ok = marks.right === 3; T.past.push({ try: tried, marks });
  if (ok) tried.forEach(el => { S.pantry[el]--; });
  trialTried(k, ok,
    () => '<div class="psteam"><span class="pc" style="background:' + potionRgb(T.ans) + '"></span><span>' + tried.map(el => esc(BERRY[el])).join(', ') + '</span></div><p class="dim">The three berries went into the pot.</p>',
    () => '<p>Three tries, and the colour would not come right. The mix was ' + T.ans.map(el => esc(BERRY[el])).join(', ') + '.</p><div class="psteam"><span class="pc" style="background:' + potionRgb(T.ans) + '"></span><span>The steam</span></div><p>Your berries are all still in the pantry.</p>',
    () => openTrial(k));
}
/* Mirror light (Gloamglass). Tap a mirror to turn it; Light it is a try, and shows where the beam went. */
const MIRROR_STOP = { rock: 'The beam stopped at a rock.', edge: 'The beam ran off the edge.', loop: 'The beam went round in a loop.' };
function mirrorGrid(T, beam, live) {
  let h = '<div class="mgrid" style="--mw:' + MIRROR_W + '">';
  for (let y = 0; y < MIRROR_H; y++) for (let x = 0; x < MIRROR_W; x++) {
    const m = T.mirrors.findIndex(q => q[0] === x && q[1] === y), rock = T.rocks.some(q => q[0] === x && q[1] === y), lamp = x === 0 && y === T.lamp, cry = x === T.crystal[0] && y === T.crystal[1];
    const cls = 'mc' + ((x + y) % 2 ? ' alt' : '') + (rock ? ' rock' : '');
    if (m >= 0) h += '<button class="' + cls + '"' + (live ? ' data-do="turn" data-i="' + m + '"' : ' disabled') + ' aria-label="Mirror, leaning ' + (T.turns[m] === '/' ? 'right' : 'left') + '"><i class="mbar ' + (T.turns[m] === '/' ? 'r' : 'l') + '"></i></button>';
    else h += '<span class="' + cls + '">' + (lamp ? '<i class="mlamp"></i>' : cry ? '<i class="mcry' + (beam && beam.lit ? ' on' : '') + '"></i>' : '') + '</span>';
  }
  if (beam) h += '<svg class="mbeam" viewBox="0 0 ' + MIRROR_W + ' ' + MIRROR_H + '" aria-hidden="true"><polyline points="' + beam.path.map(([x, y]) => (x + 0.5) + ',' + (y + 0.5)).join(' ') + '"/></svg>';
  return h + '</div>';
}
function openMirror(k, prev, reach) {
  const q = Q, T = q.world.cells[k].trial, last = T.past[T.past.length - 1];
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Turn the mirrors so that the lamp\'s beam reaches the crystal. Tap a mirror to turn it, then light the lamp to see where the beam goes.</p>' + trialLeft(T);
  h += mirrorGrid(T, T.showBeam ? last.beam : null, true);
  if (last) h += '<p class="msaid">Try ' + T.past.length + ': ' + MIRROR_STOP[last.beam.stop] + (T.showBeam ? '' : ' Light it again to see the beam.') + '</p>';
  h += '<p class="dim">' + (reach ? 'Turning mirrors is free: only lighting the lamp is a try. If it seals, nothing is lost.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="x">Leave it</button><button' + btnAttrs('main', reach ? '' : 'No way to the arch yet. Clear a way first.') + ' data-do="go">Light it</button></div>';
  trialSheet(k, h, {
    x: closeSheet,
    turn: d => { const i = +d.i; T.turns[i] = T.turns[i] === '/' ? '\\' : '/'; T.showBeam = false; sfx('pick'); openTrial(k, prev); },
    go: () => { if (Q === q) tryMirror(k); }
  });
}
function tryMirror(k) {
  const T = Q.world.cells[k].trial; if (!T || T.done || T.sealed) return;
  const beam = mirrorBeam(T, T.turns); T.past.push({ turns: T.turns.slice(), beam }); T.showBeam = true;
  trialTried(k, beam.lit,
    () => mirrorGrid(T, beam, false) + '<p class="dim">The crystal caught the light.</p>',
    () => { const ans = mirrorWay(T); return '<p>Three tries, and the beam did not reach the crystal. One way that works:</p>' + mirrorGrid(Object.assign({}, T, { turns: ans }), mirrorBeam(T, ans), false); },
    () => openTrial(k));
}
// a way of turning the mirrors that lights the crystal, for the sealed sheet
function mirrorWay(T) { const n = T.mirrors.length; for (let b = 0; b < 1 << n; b++) { const t = T.mirrors.map((_, i) => b >> i & 1 ? '\\' : '/'); if (mirrorBeam(T, t).lit) return t; } return T.turns; }

/* Tide pools (Tidehollow). Tap a pool to pour from, then a pool to pour into. A try is a run of pours: it ends when a
   pool holds the amount asked (won) or the moves run out; Start again ends it early. Either way the pools fill afresh. */
function poolsView(T, live) {
  const top = Math.max(...T.sizes);
  return '<div class="pools">' + T.sizes.map((c, i) => { const v = T.st[i]; return '<button class="pool' + (T.from === i ? ' sel' : '') + (v === T.goal ? ' goal' : '') + '"' + (live ? ' data-do="pool" data-i="' + i + '"' : ' disabled') + ' aria-label="Pool ' + (i + 1) + ': ' + v + ' of ' + c + '"><b>' + v + ' of ' + c + '</b><span class="pbox" style="height:' + Math.round(40 + 90 * c / top) + 'px"><span class="pw" style="height:' + Math.round(100 * v / c) + '%"></span></span></button>'; }).join('') + '</div>';
}
function openPools(k, prev, reach) {
  const q = Q, T = q.world.cells[k].trial;
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Pour water between the three pools until one holds exactly ' + T.goal + ' shells of water. Tap a pool to pour from, then the pool to pour into. A pour stops when the first pool is empty or the other is full.</p>' + trialLeft(T);
  h += poolsView(T, reach) + '<p class="msaid">' + (T.from !== undefined && T.from !== null ? 'Pouring from pool ' + (T.from + 1) + ': tap where to pour it.' : 'Moves ' + T.used + ' of ' + T.moves + '.') + '</p>';
  const last = T.past[T.past.length - 1]; if (last) h += '<p class="dim">Try ' + T.past.length + ': ' + (last.why === 'moves' ? 'the moves ran out' : 'started again') + '. The closest any pool came was ' + last.best + '.</p>';
  h += '<p class="dim">' + (reach ? 'Each try has ' + T.moves + ' moves. Start again ends a try early. If it seals, nothing is lost.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="again"' + (T.used ? '' : ' disabled') + '>Start again</button><button class="btn main" data-do="x">Leave it</button></div>';
  trialSheet(k, h, {
    x: () => { T.from = null; closeSheet(); },
    again: () => { if (T.used) poolsEnd(k, 'again'); },
    pool: d => {
      const i = +d.i;
      if (T.from === null || T.from === undefined) { if (T.st[i]) { T.from = i; sfx('pick'); } else toast('That pool is empty. Pick one with water in it.'); return openTrial(k, prev); }
      if (T.from === i) { T.from = null; return openTrial(k, prev); }
      const nx = poolsPour(T.sizes, T.st, T.from, i); T.from = null;
      if (!nx) { toast('That pool is already full.'); return openTrial(k, prev); }
      T.st = nx; T.used++; T.best = Math.max(T.best || 0, ...nx.filter(v => v <= T.goal)); sfx('wave');
      if (nx.includes(T.goal)) return poolsEnd(k, 'won');
      if (T.used >= T.moves) return poolsEnd(k, 'moves');
      openTrial(k, prev);
    }
  });
}
function poolsEnd(k, why) {
  const T = Q.world.cells[k].trial, won = why === 'won', shown = T.st.slice();
  T.past.push({ why, best: T.best || 0, st: shown }); T.st = T.start.slice(); T.used = 0; T.from = null; T.best = 0;
  trialTried(k, won,
    () => poolsView(Object.assign({}, T, { st: shown, from: null }), false) + '<p class="dim">One pool holds exactly ' + T.goal + '.</p>',
    () => '<p>Three tries, and no pool came to exactly ' + T.goal + '. It can be done in ' + (T.moves - 2) + ' pours.</p>',
    () => openTrial(k));
}
/* Stepping song (Cloudspire). The wind plays the round's notes on the pads; step them back in the same order. A wrong
   step is a try, and the round plays again. Hear it again is free. */
const SONG_HZ = [523, 659, 784, 988], SONG_LOOK = ['#4aa3d8', '#d24a8f', '#46c46e', '#e6d38f'];
function songPad(i, on) { const el = ui.sheet.querySelector('[data-do=pad][data-i="' + i + '"]'); if (el) el.classList.toggle('on', on); }
function songPlay(k) {
  const T = Q.world.cells[k].trial, n = T.round + 1, gap = window.__fast ? 60 : 620; T.playing = true; T.playId = (T.playId || 0) + 1; const id = T.playId;
  const still = () => Q && Q.world.cells[k].trial === T && trialShown === k && T.playId === id && !ui.sheet.hidden;
  for (let i = 0; i < n; i++) {
    setTimeout(() => { if (!still()) return; songPad(T.tune[i], true); sfx('note', SONG_HZ[T.tune[i]]); }, 500 + i * gap);
    setTimeout(() => { if (!still()) return; songPad(T.tune[i], false); }, 500 + i * gap + gap * 0.7);
  }
  setTimeout(() => { if (T.playId !== id) return; T.playing = false; if (still()) openTrial(k); }, 500 + n * gap);
}
function openSong(k, prev, reach) {
  const q = Q, T = q.world.cells[k].trial, n = T.round + 1, first = trialShown !== k;
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>The wind plays the pads in turn. Step on them in the same order. Each round adds one more.</p>';
  h += '<div class="spads">' + SONG_LOOK.map((c, i) => '<button class="spad" data-do="pad" data-i="' + i + '" style="--pc:' + c + '" aria-label="Pad ' + (i + 1) + '"' + (reach ? '' : ' disabled') + '></button>').join('') + '</div>';
  h += '<p class="msaid">' + (T.playing ? 'Listen…' : 'Round ' + T.round + ' of ' + SONG_ROUNDS + ' · your turn: step ' + (T.step + 1) + ' of ' + n) + '</p>' + trialLeft(T);
  if (T.miss) h += '<p class="dim" style="text-align:center">Try ' + T.tries + ': ' + T.miss + '</p>';
  h += '<p class="dim">' + (reach ? 'A wrong step is a try, and the round plays again. If it seals, nothing is lost.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="x">Leave it</button><button' + btnAttrs('main', reach ? '' : 'No way to the arch yet. Clear a way first.') + ' data-do="hear"' + (T.playing ? ' disabled' : '') + '>Hear it again</button></div>';
  trialSheet(k, h, {
    x: () => { T.playId = (T.playId || 0) + 1; T.playing = false; T.step = 0; closeSheet(); },
    hear: () => { T.step = 0; songPlay(k); openTrial(k, prev); },
    pad: d => {
      if (T.playing || Q !== q) return; const i = +d.i;
      sfx('note', SONG_HZ[i]); songPad(i, true); setTimeout(() => songPad(i, false), 220);
      if (T.tune[T.step] !== i) { T.miss = 'pad ' + (T.step + 1) + ' of round ' + T.round + ' was the wrong one.'; T.step = 0; return trialTried(k, false, null, () => '<p>Three wrong steps, and the song is lost on the wind. It was round ' + T.round + ' of ' + SONG_ROUNDS + '.</p>', () => { openTrial(k); songPlay(k); }); }
      T.step++;
      if (T.step < T.round + 1) return openTrial(k, prev);
      T.step = 0; T.round++;
      if (T.round > SONG_ROUNDS) { T.round = SONG_ROUNDS; return trialTried(k, true, () => '<p class="dim">All five rounds stepped, six notes in the last.</p>', null, null); }
      openTrial(k, prev); songPlay(k);
    }
  });
  if (first && reach && !T.playing) { songPlay(k); openTrial(k, prev); }
}

/* Boulder push (Mossroot). Tap a square to walk there, or tap a boulder beside you to push it. One undo a try. A try
   ends when no way to finish is left (said so), or with Start again; then the board is set out afresh. */
function boulderView(T, live) {
  const B = T.board, st = T.st, W = BOULDER_W; let h = '<div class="mgrid bgrid" style="--mw:' + W + '">';
  for (let k = 0; k < W * BOULDER_H; k++) {
    const x = k % W, y = (k - x) / W, wall = B.walls.includes(k), bo = st.b.includes(k), plate = B.plates.includes(k), me = st.p === k;
    const cls = 'mc bc' + (wall ? ' wall' : B.slick.includes(k) ? ' slick' : '') + (plate ? ' plate' : '');
    h += '<button class="' + cls + '"' + (live && !wall ? ' data-do="cell" data-k="' + k + '"' : ' disabled') + ' aria-label="' + (wall ? 'Wall' : bo ? 'Boulder' + (plate ? ' on a plate' : '') : me ? 'You' : plate ? 'Plate' : 'Moss') + '">' + (bo ? '<i class="bb' + (plate ? ' set' : '') + '"></i>' : me ? '<canvas data-ic="kin" data-size="36"></canvas>' : '') + '</button>';
  }
  return h + '</div>';
}
function openBoulder(k, prev, reach) {
  const q = Q, T = q.world.cells[k].trial;
  if (!T.board) { T.board = boulderBoard(RNG(T.seed)); if (!T.board) { T.done = true; toast('The boulders are already in place.'); return; } T.st = { p: T.board.start.p, b: T.board.start.b.slice() }; T.pushes = 0; T.undo = null; T.undoLeft = 1; }
  const set = T.st.b.filter(b => T.board.plates.includes(b)).length;
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Push the mossy boulders onto all three plates. On slick moss a boulder slides until something stops it. Tap a square to walk there, or a boulder beside you to push it.</p>';
  h += boulderView(T, reach) + '<p class="msaid">' + set + ' of 3 plates · ' + T.pushes + (T.pushes === 1 ? ' push' : ' pushes') + '</p>' + trialLeft(T);
  if (T.miss) h += '<p class="dim" style="text-align:center">Try ' + T.tries + ': ' + T.miss + '</p>';
  h += '<p class="dim">' + (reach ? 'One undo each try. Start again ends a try early. If it seals, nothing is lost.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="undo"' + (T.undo && T.undoLeft ? '' : ' disabled') + '>Undo</button><button class="btn" data-do="again"' + (T.pushes ? '' : ' disabled') + '>Start again</button><button class="btn main" data-do="x">Leave it</button></div>';
  trialSheet(k, h, {
    x: closeSheet,
    undo: () => { if (T.undo && T.undoLeft) { T.st = T.undo; T.undo = null; T.undoLeft--; T.pushes--; sfx('slide'); } openTrial(k, prev); },
    again: () => { if (T.pushes) boulderEnd(k, 'You started again.'); },
    cell: d => {
      if (Q !== q) return; const to = +d.k, W = BOULDER_W, px = T.st.p % W, py = (T.st.p - px) / W, tx = to % W, ty = (to - tx) / W;
      const bi = T.st.b.indexOf(to);
      if (bi >= 0) {
        const h = BOULDER_D.findIndex(dd => px + dd[0] === tx && py + dd[1] === ty);
        if (h < 0) { toast('Walk up beside a boulder to push it.'); return; }
        const n = boulderPush(T.board, T.st, bi, h); if (!n) { toast('That boulder will not move that way.'); sfx('no'); return; }
        T.undo = { p: T.st.p, b: T.st.b.slice() }; T.st = n; T.pushes++; sfx('slide');
        if (boulderDone(T.board, T.st)) return trialTried(k, true, () => boulderView(T, false) + '<p class="dim">Every plate is pressed, in ' + T.pushes + (T.pushes === 1 ? ' push.' : ' pushes.') + '</p>', null, null);
        if (boulderSolve(T.board, T.st, 30000) === -1) { if (!T.undoLeft) return boulderEnd(k, 'A boulder got stuck, with no way to finish from there.'); toast('A boulder is stuck. Undo, or start again.', 3200); }
        return openTrial(k, prev);
      }
      if (!boulderReach(T.board, T.st).has(to)) { toast('No way to walk there.'); return; }
      T.st = { p: to, b: T.st.b }; openTrial(k, prev);
    }
  });
}
function boulderEnd(k, why) {
  const T = Q.world.cells[k].trial; T.miss = why;
  T.st = { p: T.board.start.p, b: T.board.start.b.slice() }; T.pushes = 0; T.undo = null; T.undoLeft = 1;
  trialTried(k, false, null, () => '<p>Three tries, and the plates are not all pressed. It can be done in ' + T.board.least + ' pushes.</p>', () => openTrial(k));
}
/* Drawing: the arch in its wall, and the carved stones on the floor. */
function drawTrialArch(c, X, Y, s, t, T, icon) {
  const cx = X + s / 2, by = Y + s * 0.96, won = T && T.done, shut = T && T.sealed;
  c.save(); c.lineJoin = 'round';
  if (!shut) glow(c, cx, Y + s * 0.55, s * 0.75, won ? 46 : 270, 90, 70, won ? 0.55 : 0.32 + (icon ? 0 : 0.1 * Math.sin(t * 2.4)));
  c.fillStyle = shut ? '#5c566c' : '#7b7290'; c.strokeStyle = '#2f2944'; c.lineWidth = Math.max(1.5, s * 0.035);
  c.beginPath(); c.moveTo(X + s * 0.08, by); c.lineTo(X + s * 0.08, Y + s * 0.5); c.arc(cx, Y + s * 0.5, s * 0.42, Math.PI, 0); c.lineTo(X + s * 0.92, by); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * s * 0.26, Y + s * 0.5 + Math.sin(a) * s * 0.26); c.lineTo(cx + Math.cos(a) * s * 0.42, Y + s * 0.5 + Math.sin(a) * s * 0.42); c.stroke(); }
  const g = c.createLinearGradient(0, Y + s * 0.3, 0, by); g.addColorStop(0, won ? '#ffe7a0' : '#1d1638'); g.addColorStop(1, won ? '#f2b84b' : '#2c2350'); c.fillStyle = g;
  c.beginPath(); c.moveTo(cx - s * 0.25, by); c.lineTo(cx - s * 0.25, Y + s * 0.52); c.arc(cx, Y + s * 0.52, s * 0.25, Math.PI, 0); c.lineTo(cx + s * 0.25, by); c.closePath(); c.fill();
  if (shut) { c.strokeStyle = '#8b6fb0'; c.lineWidth = Math.max(1.5, s * 0.05); c.beginPath(); c.moveTo(cx - s * 0.18, Y + s * 0.48); c.lineTo(cx + s * 0.18, by - s * 0.06); c.moveTo(cx + s * 0.18, Y + s * 0.48); c.lineTo(cx - s * 0.18, by - s * 0.06); c.stroke(); }
  else if (T && T.id === 'potion') {   // a little pot in the doorway, steaming
    c.fillStyle = won ? '#3a2a1a' : '#15101f'; c.beginPath(); c.ellipse(cx, Y + s * 0.78, s * 0.13, s * 0.1, 0, 0, TAU); c.fill();
    c.fillStyle = won ? '#fff6d0' : '#ff9a6b'; c.beginPath(); c.ellipse(cx, Y + s * 0.72, s * 0.11, s * 0.035, 0, 0, TAU); c.fill();
    c.strokeStyle = won ? '#fff' : '#c7a8ff'; c.lineWidth = Math.max(1, s * 0.025); c.beginPath(); c.moveTo(cx - s * 0.03, Y + s * 0.66); c.quadraticCurveTo(cx - s * 0.07, Y + s * 0.6, cx - s * 0.02, Y + s * 0.54); c.moveTo(cx + s * 0.04, Y + s * 0.66); c.quadraticCurveTo(cx, Y + s * 0.6, cx + s * 0.05, Y + s * 0.54); c.stroke();
  } else if (T && T.id === 'mirror') {   // a crystal
    c.fillStyle = won ? '#fff' : '#c7a8ff'; c.beginPath(); c.moveTo(cx, Y + s * 0.56); c.lineTo(cx + s * 0.08, Y + s * 0.7); c.lineTo(cx, Y + s * 0.84); c.lineTo(cx - s * 0.08, Y + s * 0.7); c.closePath(); c.fill();
  } else if (T && T.id === 'pools') {   // a drop of water
    c.fillStyle = won ? '#fff' : '#8fc8ff'; c.beginPath(); c.moveTo(cx, Y + s * 0.56); c.quadraticCurveTo(cx + s * 0.1, Y + s * 0.7, cx + s * 0.08, Y + s * 0.76); c.arc(cx, Y + s * 0.76, s * 0.08, 0, Math.PI); c.quadraticCurveTo(cx - s * 0.1, Y + s * 0.7, cx, Y + s * 0.56); c.fill();
  } else if (T && T.id === 'boulder') {   // a mossy boulder
    c.fillStyle = won ? '#fff' : '#9a9ab0'; c.beginPath(); c.arc(cx, Y + s * 0.76, s * 0.1, 0, TAU); c.fill(); c.fillStyle = '#7ccf6f'; c.beginPath(); c.arc(cx, Y + s * 0.74, s * 0.1, Math.PI * 1.15, Math.PI * 1.85); c.fill();
  } else if (T && T.id === 'song') {   // a note
    c.fillStyle = won ? '#fff' : '#c7a8ff'; c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(1, s * 0.025); c.beginPath(); c.ellipse(cx - s * 0.03, Y + s * 0.8, s * 0.055, s * 0.04, -0.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx + s * 0.02, Y + s * 0.79); c.lineTo(cx + s * 0.02, Y + s * 0.6); c.lineTo(cx + s * 0.08, Y + s * 0.64); c.stroke();
  } else { c.fillStyle = won ? '#fff' : '#c7a8ff'; starPath(c, cx, Y + s * 0.68, s * 0.09, s * 0.04, 4, 0); c.fill(); }
  c.restore();
}
function drawRuneStone(c, X, Y, s, t, read) {
  // a round flat stone set into the floor, a glowing rune cut into it: violet until read, then quiet
  const cx = X + s / 2, cy = Y + s * 0.58, rx = s * 0.34, ry = s * 0.22; c.save();
  if (!read) glow(c, cx, cy, s * 0.46, 270, 90, 70, 0.3 + 0.12 * Math.sin(t * 3 + X));
  c.fillStyle = '#4a4262'; c.beginPath(); c.ellipse(cx, cy + s * 0.04, rx, ry, 0, 0, TAU); c.fill();
  c.fillStyle = read ? '#8d86a3' : '#a79fc2'; c.strokeStyle = '#2f2944'; c.lineWidth = Math.max(1, s * 0.025);
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = read ? '#5d5476' : '#f0e4ff'; c.lineWidth = Math.max(1.2, s * 0.04); c.lineCap = 'round';
  if (!read) { c.shadowColor = '#c7a8ff'; c.shadowBlur = s * 0.12; }
  c.beginPath(); c.moveTo(cx - s * 0.12, cy + s * 0.08); c.lineTo(cx, cy - s * 0.12); c.lineTo(cx + s * 0.12, cy + s * 0.08); c.moveTo(cx - s * 0.07, cy); c.lineTo(cx + s * 0.07, cy); c.stroke();
  c.restore();
}
// the journal's trial badges
function trialsJournal(cell) {
  if (!trialsOpen()) return ''; const j = S.j.trials, n = TRIAL_IDS.filter(id => j.kinds[id]).length, has = S.wardrobe && S.wardrobe.includes('cape');
  return '<h3>Trials · ' + j.won + ' won of ' + j.tried + ' tried · ' + n + ' of ' + TRIAL_IDS.length + ' kinds</h3><p class="dim">Every won trial also brings a rare seed for the garden.</p><div class="grid">' + TRIAL_IDS.map(id => cell('trial:' + id + ':won', TRIALS[id].name, j.kinds[id], '×' + (j.kinds[id] || 0))).join('') + '</div>' +
    '<div class="card"><canvas data-ic="thing:wear:cape" data-size="48"' + (has ? '' : ' style="opacity:.55"') + '></canvas><div class="tx"><strong>The trial cape</strong><small>' + (has ? 'Earned. It is in the wardrobe.' : 'Win ' + TRIAL_CAPE + ' trials to earn it. ' + j.won + ' so far.') + '</small></div></div>';
}
