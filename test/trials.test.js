// Trials (spec section 4.4.17), the generator's half: every rune lock's three clues leave exactly one order; a trial
// changes nothing else about its world, so every world test/gen.test.js proves finishable stays finishable; the arch
// stands in a wall next to the planned route; and the carved stones lie on bare floor the route reaches.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS), problems = [];
let locks = 0, worlds = 0, withTrial = 0, asked = 0, others = 0;
const say = (what, seed) => { if (problems.length < 20) problems.push(what + ' (seed ' + seed + ')'); };

// 1. the lock itself: 20,000 locks, each with one answer that its clues alone leave, and marks that tell the truth
const r = C.RNG(2611);
for (let i = 0; i < 20000; i++) {
  const L = C.runeLock(C.RNG(r.int(1, 1e9))); locks++;
  const left = C.runeLeft(L.clues);
  if (L.clues.length !== 3) say('a lock without three clues', i);
  if (left.length !== 1 || left[0].join() !== L.ans.join()) say('clues that do not leave exactly the answer', i);
  if (new Set(L.ans).size !== 3 || L.ans.some(k => !C.RUNE_KINDS.includes(k))) say('an answer that is not three different kinds', i);
  if (C.runeMarks(L.ans, L.ans).some(m => m !== 'ok')) say('the answer not marked right', i);
}
const m = C.runeMarks(['ember', 'tide', 'stone'], ['tide', 'gale', 'stone']);
if (m.join() !== 'near,no,ok') problems.push('marks for a sample try: ' + m.join());

// 2. worlds: the same seed with and without a trial differs only in the trial's arch (and the rune lock's carved
// stones); a world type has only its own trial, and one with none has none
const byBiome = {}; for (const id of C.TRIAL_IDS) byBiome[C.TRIALS[id].biome] = id;
const tb = Object.keys(byBiome), made = {}, wanted = {};
const rw = C.RNG(97);
for (let i = 0; i < 4000; i++) {
  const seed = rw.int(1, 1e9), q = rw.int(8, 38), size = rw.pick(['nook', 'vale', 'realm']), n = rw.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: rw.pick(kinds), max: rw.int(3, 5) }));
  const biome = i % 5 ? tb[i % tb.length] : rw.pick(C.BIOMES).id, id = byBiome[biome];
  const opts = { eggOk: true, can: party.map(p => p.kind), vault: rw.chance(0.5), puzzle: rw.chance(0.4), relic: rw.chance(0.4) };
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ trial: 1 }, opts)); worlds++;
  if (id) { asked++; wanted[id] = (wanted[id] || 0) + 1; }
  const strip = c => JSON.stringify(Object.assign({}, c, { trial: undefined, rune: undefined }));
  if (w.cells.length !== plain.cells.length || w.cells.some((c, k) => strip(c) !== strip(plain.cells[k]))) say('a trial changed its world', seed);
  if (!w.trial) { if (w.cells.some(c => c.trial || c.rune)) say('trial parts with no trial', seed); continue; }
  if (!id || w.trial.id !== id) { others++; continue; }
  withTrial++; made[id] = (made[id] || 0) + 1;
  const region = C.planSolve(w), k = w.trial.y * w.W + w.trial.x, cell = w.cells[k], T = cell.trial;
  if (cell.t !== 'wall' || cell.vault || cell.puzzle || cell.relic) say('an arch not in a bare wall', seed);
  if (C.nearIn(w, region, w.trial.x, w.trial.y) < 0) say('an arch away from the route', seed);
  if (!T || T.id !== id || T.tries || T.done || T.sealed) say('a trial that does not start fresh', seed);
  const stones = w.cells.map((c, j) => [c, j]).filter(([c]) => c.rune);
  if (id !== 'rune') { if (stones.length) say('carved stones without a rune lock', seed); continue; }
  if (stones.length !== 3 || stones.map(([c]) => c.rune).sort().join() !== '1,2,3') say('not three carved stones', seed);
  if (stones.some(([c, j]) => c.t !== 'floor' || !region.has(j) || c.item || c.enemy)) say('a carved stone off the route or under something', seed);
  if (C.runeLeft(T.clues).length !== 1) say('a world lock with more than one answer', seed);
}

// 3. the potion pot: every mix has a colour of its own; the mix is drawn only from berries the pantry holds; and a
// player told one berry by the smell can work out any mix in three tries from what each try says, without the colour
const A = C.POTION_ALL, cols = new Set(A.map(m => C.potionColour(m).join()));
if (A.length !== 56 || cols.size !== 56) problems.push('potion mixes without a colour of their own: ' + cols.size + ' of ' + A.length);
const rp = C.RNG(5150); let picks = 0, nones = 0;
for (let i = 0; i < 5000; i++) {
  const have = {}; C.ELS.forEach(el => { if (rp.chance(0.6)) have[el] = rp.int(0, 5); });
  const tot = C.ELS.reduce((t, el) => t + Math.min(3, have[el] || 0), 0), mix = C.potionPick(C.RNG(rp.int(1, 1e9)), have);
  if (tot < 3) { if (mix) say('a mix from fewer than three berries', i); nones++; continue; }
  picks++;
  if (!mix || mix.length !== 3 || C.ELS.some(el => mix.filter(b => b === el).length > (have[el] || 0))) say('a mix the pantry cannot make', i);
}
const fb = (a, t) => { const m = C.potionMarks(a, t); return m.right + ':' + m.warm; };
function best(c) { let b = null, bs = 1e9; for (const g of A) { const parts = {}; for (const x of c) { const k = fb(x, g); parts[k] = (parts[k] || 0) + 1; } const v = Math.max(...Object.values(parts)) - (c.some(x => x.join() === g.join()) ? 0.5 : 0); if (v < bs) { bs = v; b = g; } } return b; }
let solved = 0, games = 0;
for (const ans of A) for (const smell of new Set(ans)) {
  games++; let c = A.filter(x => x.includes(smell)), g = best(c);
  for (let t = 0; t < 3; t++) { if (g.join() === ans.join()) { solved++; break; } const k = fb(ans, g); c = c.filter(x => fb(x, g) === k); g = c.length === 1 ? c[0] : best(c); }
}
if (C.potionMarks(['ember', 'ember', 'tide'], ['ember', 'tide', 'glow']).right !== 2) problems.push('potion berries not counted as a handful');
if (solved < games * 0.9) problems.push('potion mixes too hard to work out: ' + solved + ' of ' + games);

// 4. mirror light: 5,000 boards, each with a way to light the crystal, none already lit, and the lamp's beam stopping
// somewhere it can say; 5. tide pools: 5,000 puzzles, each one doable in the moves a try has, and never at the start
let boards = 0, pools = 0;
const rm = C.RNG(404);
for (let i = 0; i < 5000; i++) {
  const B = C.mirrorBoard(C.RNG(rm.int(1, 1e9))); boards++;
  if (!B) { say('no mirror board', i); continue; }
  if (B.mirrors.length < 4 || B.mirrors.length > 7) say('a board with ' + B.mirrors.length + ' mirrors', i);
  if (C.mirrorBeam(B, B.turns).lit) say('a board already lit', i);
  let way = false; const n = B.mirrors.length; for (let b = 0; b < 1 << n && !way; b++) way = C.mirrorBeam(B, B.mirrors.map((_, j) => b >> j & 1 ? '\\' : '/')).lit;
  if (!way) say('a board that cannot be lit', i);
  if (B.rocks.some(q => q[0] === 0 && q[1] === B.lamp) || B.mirrors.some(q => q[0] === B.crystal[0] && q[1] === B.crystal[1])) say('a rock on the lamp or a mirror on the crystal', i);
  const P = C.poolsPuzzle(C.RNG(rm.int(1, 1e9))); pools++;
  const least = C.poolsLeast(P.sizes, P.start, P.goal);
  if (least < 3 || least > P.moves - 2 || P.start.includes(P.goal)) say('a tide pools puzzle not doable in its moves', i);
}
// 6. stepping song: 5,000 tunes of six notes on four pads, never the same pad three times running; 7. boulder push:
// 300 boards (each made by search), every one finishable in its least pushes, checked again by a second search
let tunes = 0, bboards = 0; const rs = C.RNG(777);
for (let i = 0; i < 5000; i++) {
  const t = C.stepTune(C.RNG(rs.int(1, 1e9))).tune; tunes++;
  if (t.length !== C.SONG_ROUNDS + 1 || t.some(p => p < 0 || p >= C.SONG_PADS) || t.some((p, j) => j >= 2 && p === t[j - 1] && p === t[j - 2])) say('a tune out of shape', i);
}
for (let i = 0; i < 300; i++) {
  const B = C.boulderBoard(C.RNG(rs.int(1, 2e9))); bboards++;
  if (!B) { say('no boulder board', i); continue; }
  const st = { p: B.start.p, b: B.start.b.slice() }, cells = [st.p, ...st.b, ...B.plates, ...B.walls];
  if (new Set(cells).size !== cells.length) say('a boulder board with two things on a square', i);
  if (B.plates.some(k => B.slick.includes(k)) || B.start.b.some(k => B.plates.includes(k))) say('a plate on slick moss or a boulder already on a plate', i);
  const again = C.boulderSolve(B, st, 200000);
  if (again !== B.least || B.least < 5) say('a boulder board not finishable in its least pushes (' + again + ' and ' + B.least + ')', i);
}
console.log({ locks, worlds, asked, withTrial, made, wanted, others, potionPicks: picks, potionNone: nones, potionSolvedBlind: solved + ' of ' + games, boards, pools, tunes, bboards, problems: problems.length });
for (const id of C.TRIAL_IDS) if ((made[id] || 0) < (wanted[id] || 0) * 0.9) problems.push('too few ' + C.TRIALS[id].name + ' worlds got their trial: ' + (made[id] || 0) + ' of ' + wanted[id]);
if (others) problems.push(others + ' trials in the wrong world type');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
