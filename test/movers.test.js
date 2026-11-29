// Things that move (spec section 4.4.19), the generator's half: a world with them is the same world as without them,
// apart from the moving things; a wandering gloom is one off the way, walking a straight beat of quiet tiles; a rolling
// boulder crosses a quiet step of the way to the portal between two plain walls; a lost little waits where the plan
// reaches, never in a journey errand's world. So every world test/gen.test.js proves finishable stays finishable.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS), problems = [];
const say = (what, seed) => { if (problems.length < 20) problems.push(what + ' (seed ' + seed + ')'); };
let worlds = 0, wanders = 0, rollers = 0, losts = 0, wild = 0;
const r = C.RNG(4419);
for (let i = 0; i < 6000; i++) {
  const seed = r.int(1, 1e9), q = r.int(10, 38), size = i % 4 === 3 ? 'wild' : r.pick(['nook', 'vale', 'realm']), n = r.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: r.pick(kinds), max: r.int(3, 5) })), biome = r.pick(C.BIOMES).id;
  const errand = r.chance(0.2) ? { id: r.pick(C.ERRAND_IDS), el: r.pick(C.ELS) } : null;
  const opts = { eggOk: true, can: party.map(p => p.kind), vault: r.chance(0.5), puzzle: r.chance(0.4), relic: r.chance(0.4), trial: r.chance(0.5), errand };
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ movers: true }, opts));
  if (!plain || !w) { say('no world', seed); continue; }
  worlds++; if (size === 'wild') wild++;
  const lostK = w.lost ? w.lost.y * w.W + w.lost.x : -1;
  const strip = (c, k) => { const o = Object.assign({}, c, { hole: undefined }); if (o.enemy) o.enemy = Object.assign({}, o.enemy, { walk: undefined }); if (k === lostK) o.item = undefined; return JSON.stringify(o); };
  const strip0 = (c, k) => { const o = Object.assign({}, c); if (k === lostK) o.item = undefined; return JSON.stringify(o); };
  if (w.cells.length !== plain.cells.length || w.cells.some((c, k) => strip(c, k) !== strip0(plain.cells[k], k))) say('moving things changed their world', seed);
  if (plain.cells.some(c => c.hole || (c.enemy && c.enemy.walk) || (c.item && c.item.k === 'lost'))) say('moving things in a world that did not ask for them', seed);
  const region = C.planSolve(w), beats = new Set();
  w.cells.forEach((c, k) => {
    if (!c.enemy || !c.enemy.walk) return; wanders++;
    const B = c.enemy.walk, x = k % w.W, y = (k - x) / w.W;
    if (c.crit || c.lock || c.enemy.boss || c.enemy.giant) say('a wandering gloom the route needs', seed);
    if (B.beat.length < 3 || B.beat.length > 5 || B.beat[B.i] !== k) say('a beat out of shape', seed);
    const xs = B.beat.map(b => b % w.W), ys = B.beat.map(b => (b - b % w.W) / w.W);
    if (!(xs.every(v => v === x) || ys.every(v => v === y))) say('a beat that is not straight', seed);
    for (let j = 1; j < B.beat.length; j++) if (Math.abs(xs[j] - xs[j - 1]) + Math.abs(ys[j] - ys[j - 1]) !== 1) say('a beat with a gap', seed);
    B.beat.forEach(b => { beats.add(b); if (b !== k && !C.moverBare(w, b, true)) say('a beat over something that is not a quiet tile', seed); });
  });
  for (const o of w.rollers || []) {
    rollers++;
    const [a, k, b] = [o.a, o.k, o.b], ok = j => w.cells[j] && w.cells[j].t === 'wall' && w.cells[j].hole;
    if (!ok(a) || !ok(b)) say('a boulder without its two holes in plain walls', seed);
    if (!C.moverBare(w, k) || !region.has(k)) say('a boulder crossing a tile that is not a quiet step of the way', seed);
    if (Math.abs(a - k) !== Math.abs(b - k) || a + b !== 2 * k) say('a boulder track that is not straight', seed);
    if (beats.has(k)) say('a boulder crossing a gloom\'s beat', seed);
  }
  if (w.lost) {
    losts++; const c = w.cells[lostK];
    if (errand) say('a lost little in a journey errand\'s world', seed);
    if (!c.item || c.item.k !== 'lost' || !region.has(lostK) || beats.has(lostK)) say('a lost little out of reach or on a beat', seed);
  }
}
console.log({ worlds, wild, wanders, rollers, losts, problems: problems.length });
if (wanders < worlds * 0.15 || rollers < worlds * 0.2 || losts < worlds * 0.15) problems.push('too few moving things');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
