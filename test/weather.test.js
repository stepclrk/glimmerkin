// Weather (spec section 4.4.21), the generator's half: a world with weather is the same world as without it, apart from
// a rain world's dry hollow; the hollow is a bare wall between two floor tiles the plan already reaches, never beside
// slick moss, so filling it only adds a shortcut; wind keeps out of Mossroot and Cloudspire, fog out of Gloamglass.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS), problems = [];
const say = (what, seed) => { if (problems.length < 20) problems.push(what + ' (seed ' + seed + ')'); };
let worlds = 0, rained = 0, hollows = 0; const seen = {};
const r = C.RNG(4421);
for (let i = 0; i < 5000; i++) {
  const seed = r.int(1, 1e9), q = r.int(14, 38), size = r.pick(['nook', 'vale', 'realm', 'wild']), n = r.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: r.pick(kinds), max: r.int(3, 5) })), biome = r.pick(C.BIOMES).id;
  const opts = { eggOk: true, can: party.map(p => p.kind), trial: r.chance(0.5), movers: r.chance(0.7), twoWays: r.chance(0.7), vault: r.chance(0.5), puzzle: r.chance(0.4) };
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ weather: true }, opts));
  if (!plain || !w) { say('no world', seed); continue; }
  worlds++; seen[w.weather || 'none'] = (seen[w.weather || 'none'] || 0) + 1;
  const strip = c => JSON.stringify(Object.assign({}, c, { hollow: undefined }));
  if (w.cells.some((c, k) => strip(c) !== strip(plain.cells[k]))) say('weather changed its world', seed);
  if (w.weather === 'wind' && (w.rule === 'mossroot' || w.rule === 'cloudspire')) say('wind in ' + w.rule, seed);
  if (w.weather === 'fog' && w.rule === 'gloamglass') say('fog in the dark', seed);
  if (w.weather !== 'rain') { if (w.hollow || w.cells.some(c => c.hollow)) say('a hollow without rain', seed); continue; }
  rained++; if (!w.hollow) continue; hollows++;
  const region = C.planSolve(w), k = w.hollow.y * w.W + w.hollow.x, x = w.hollow.x, y = w.hollow.y, c = w.cells[k];
  if (c.t !== 'wall' || Object.keys(c).some(f => f !== 't' && f !== 'hollow' && c[f])) say('a hollow that is not a bare wall', seed);
  const [dx, dy] = x % 2 ? [1, 0] : [0, 1], a = (y - dy) * w.W + x - dx, b = (y + dy) * w.W + x + dx;
  if (!region.has(a) || !region.has(b)) say('a hollow joining a tile the plan does not reach', seed);
  if (C.DIRS.some(([ex, ey]) => { const p = x + ex, q2 = y + ey; return p >= 0 && q2 >= 0 && p < w.W && q2 < w.H && w.cells[q2 * w.W + p].slick; })) say('a hollow beside slick moss', seed);
  // filled, the portal is still reached and nothing the plan reached is lost
  c.t = 'floor'; const after = C.planSolve(w); c.t = 'wall';
  if ([...region.keys()].some(j => !after.has(j)) || after.bad) say('a filled hollow that changes the way', seed);
}
console.log({ worlds, seen, rained, hollows, problems: problems.length });
if (hollows < rained * 0.8 || !seen.rain || !seen.fog || !seen.wind) problems.push('too little weather');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
