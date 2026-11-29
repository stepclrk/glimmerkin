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

// 2. worlds: the same seed with and without a trial differs only in the trial's arch and its carved stones
const rw = C.RNG(97);
for (let i = 0; i < 3000; i++) {
  const seed = rw.int(1, 1e9), q = rw.int(8, 38), size = rw.pick(['nook', 'vale', 'realm']), n = rw.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: rw.pick(kinds), max: rw.int(3, 5) }));
  const biome = i % 4 ? 'stonesong' : rw.pick(C.BIOMES).id;
  const opts = { eggOk: true, can: party.map(p => p.kind), vault: rw.chance(0.5), puzzle: rw.chance(0.4), relic: rw.chance(0.4) };
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ trial: 1 }, opts)); worlds++;
  if (biome === 'stonesong' && !plain.plain) asked++;
  const strip = c => JSON.stringify(Object.assign({}, c, { trial: undefined, rune: undefined }));
  if (w.cells.length !== plain.cells.length || w.cells.some((c, k) => strip(c) !== strip(plain.cells[k]))) say('a trial changed its world', seed);
  if (!w.trial) { if (biome !== 'stonesong' && w.cells.some(c => c.trial || c.rune)) say('a trial outside Stonesong', seed); continue; }
  if (biome !== 'stonesong') { others++; continue; }
  withTrial++;
  const region = C.planSolve(w), k = w.trial.y * w.W + w.trial.x, cell = w.cells[k], T = cell.trial;
  if (cell.t !== 'wall' || cell.vault || cell.puzzle || cell.relic) say('an arch not in a bare wall', seed);
  if (C.nearIn(w, region, w.trial.x, w.trial.y) < 0) say('an arch away from the route', seed);
  if (!T || T.id !== 'rune' || T.tries || T.done || T.sealed) say('a trial that does not start fresh', seed);
  const stones = w.cells.map((c, j) => [c, j]).filter(([c]) => c.rune);
  if (stones.length !== 3 || stones.map(([c]) => c.rune).sort().join() !== '1,2,3') say('not three carved stones', seed);
  if (stones.some(([c, j]) => c.t !== 'floor' || !region.has(j) || c.item || c.enemy)) say('a carved stone off the route or under something', seed);
  if (C.runeLeft(T.clues).length !== 1) say('a world lock with more than one answer', seed);
}

console.log({ locks, worlds, stonesongAsked: asked, withTrial, rate: +(withTrial / Math.max(1, asked)).toFixed(3), others, problems: problems.length });
if (withTrial < asked * 0.9) problems.push('too few Stonesong worlds got their trial: ' + withTrial + ' of ' + asked);
if (others) problems.push(others + ' trials outside Stonesong');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
