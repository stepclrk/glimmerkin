// Two ways out (spec section 4.4.20), the generator's half: a world with a quick portal is the same world as without
// it apart from that tile; the quick portal is on a quiet tile the plan reaches, at most a third of the way to the far
// portal, which is at least eight steps away; a nook never has one. So every finishable world stays finishable.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS), problems = [];
const say = (what, seed) => { if (problems.length < 20) problems.push(what + ' (seed ' + seed + ')'); };
let worlds = 0, quick = 0, nooks = 0;
const r = C.RNG(4420);
for (let i = 0; i < 5000; i++) {
  const seed = r.int(1, 1e9), q = r.int(12, 38), size = r.pick(['nook', 'vale', 'realm', 'wild']), n = r.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: r.pick(kinds), max: r.int(3, 5) })), biome = r.pick(C.BIOMES).id;
  const opts = { eggOk: true, can: party.map(p => p.kind), trial: r.chance(0.5), movers: r.chance(0.7), vault: r.chance(0.5) };
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ twoWays: true }, opts));
  if (!plain || !w) { say('no world', seed); continue; }
  worlds++;
  const strip = c => JSON.stringify(Object.assign({}, c, { quick: undefined }));
  if (w.cells.some((c, k) => strip(c) !== strip(plain.cells[k]))) say('a quick portal changed its world', seed);
  if (!w.quick) { if (w.cells.some(c => c.quick)) say('a quick tile with no quick portal', seed); continue; }
  quick++; if (size === 'nook') nooks++;
  const region = C.planSolve(w), k = w.quick.y * w.W + w.quick.x, far = C.pathFrom(region, w.exit.y * w.W + w.exit.x).length - 1, d = C.pathFrom(region, k).length - 1;
  if (!region.has(k) || !w.cells[k].quick) say('a quick portal out of reach', seed);
  if (far < C.TWO_WAYS_FAR || d < 2 || d > far / 3) say('a quick portal not near the start, or a far portal not far (' + d + ' of ' + far + ')', seed);
  const c = Object.assign({}, w.cells[k], { quick: undefined }); if (c.t !== 'floor' || c.item || c.enemy) say('a quick portal on a busy tile', seed);
}
console.log({ worlds, quick, problems: problems.length });
if (nooks) problems.push(nooks + ' nooks with two ways out');
if (quick < worlds * 0.15) problems.push('too few worlds with two ways out');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
