// Crossings (spec section 4.4.31), the generator's half: a world with a broken bridge or a swamp is the same world as
// without, apart from the bridge's own tile, its planks and the swamp's marks. The bridge is the only way on, its
// planks lie where the plan reaches without crossing it, and the plan still reaches everything it did. A swamp is a
// patch of plain walls and bare floor (with finds, blockers and glooms in plain sight), and testing it one tile at a time reaches all the ground it covers.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS), problems = [];
const say = (what, seed) => { if (problems.length < 20) problems.push(what + ' (seed ' + seed + ')'); };
let worlds = 0, bridges = 0, swamps = 0, both = 0, planks = 0; const sizes = {};
const r = C.RNG(9917);
for (let i = 0; i < 6000; i++) {
  const seed = r.int(1, 1e9), q = r.int(11, 38), size = r.pick(['nook', 'vale', 'realm', 'wild']), n = r.int(1, 3);
  const party = Array.from({ length: n }, () => ({ kind: r.pick(kinds), max: r.int(3, 5) })), biome = r.pick(C.BIOMES).id;
  const opts = { eggOk: true, can: party.map(p => p.kind), trial: r.chance(0.5), movers: r.chance(0.7), twoWays: r.chance(0.7), weather: r.chance(0.7), vault: r.chance(0.5), puzzle: r.chance(0.4) };
  if (size !== 'wild' && r.chance(0.4)) opts.shape = r.pick(C.SHAPE_IDS);
  const plain = C.genWorld(seed, party, q, size, biome, opts), w = C.genWorld(seed, party, q, size, biome, Object.assign({ crossings: { bridge: 0.8, swamp: 0.9 } }, opts));
  if (!plain || !w) { say('no world', seed); continue; }
  worlds++;
  const W = w.W, key = p => p.y * W + p.x, bk = w.bridge ? key(w.bridge) : -1, pk = new Set((w.planks || []).map(key));
  const strip = (c, k) => JSON.stringify(Object.assign({}, c, { bog: undefined }, k === bk ? { t: 'floor' } : null, pk.has(k) ? { item: undefined } : null));
  if (w.cells.some((c, k) => strip(c, k) !== strip(plain.cells[k], -2))) say('a crossing changed its world', seed);
  if (plain.cells.some(c => c.bog || c.t === 'bridge' || (c.item && c.item.k === 'plank')) || plain.bridge || plain.swamp) say('a crossing nobody asked for', seed);
  for (const f of ['need', 'rule', 'weather', 'size', 'shape']) if (w[f] !== plain[f]) say('a crossing changed the world\'s ' + f, seed);
  const before = C.planSolve(plain), after = C.planSolve(w), ek = key(w.exit);
  if (!after.has(ek) || after.bad) say('a world that cannot be finished', seed);
  if ([...before.keys()].some(k => !after.has(k))) say('ground the plan no longer reaches', seed);
  if (w.bridge && w.swamp) both++;
  if (w.bridge) {
    bridges++; planks += w.planks.length;
    const c = w.cells[bk];
    if (c.t !== 'bridge' || Object.keys(c).some(f => f !== 't' && c[f])) say('a bridge that is not a bare step', seed);
    if ((w.bridge.x + w.bridge.y) % 2 !== 1) say('a bridge off the steps between places', seed);
    if (w.planks.length !== (w.size === 'nook' ? 1 : w.size === 'wild' ? 3 : 2)) say('the wrong number of planks', seed);
    // shut, with no planks counted: the portal is out of reach and every plank is in reach
    const keep = w.planks; w.planks = [{ x: -1, y: 0 }]; const shut = C.planSolve(w); w.planks = keep;
    if (shut.has(ek)) say('a way round the bridge for the plan', seed);
    for (const p of w.planks) { const pc = w.cells[key(p)]; if (!shut.has(key(p))) say('a plank past the bridge', seed); if (pc.t !== 'floor' || !pc.item || pc.item.k !== 'plank') say('a plank that is not there', seed); }
    if (w.cells.filter(c2 => c2.item && c2.item.k === 'plank').length !== w.planks.length) say('a stray plank', seed);
    // everything else cleared, opened, burnt and filled: still no way round
    const was = w.cells.map(c2 => [c2.t, c2.cleared, c2.enemy]);
    w.cells.forEach(c2 => { if (c2.t === 'ob') c2.cleared = true; else if (c2.t === 'thicket' || c2.hollow) c2.t = 'floor'; c2.enemy = null; });
    if (C.flood(w, w.start.x, w.start.y, { gateOpen: true, songOpen: true }).has(ek)) say('a way round the bridge', seed);
    w.cells.forEach((c2, k) => { [c2.t, c2.cleared, c2.enemy] = was[k]; });
    if (C.DIRS.some(([dx, dy]) => { const a = w.bridge.x + dx, b = w.bridge.y + dy; return a >= 0 && b >= 0 && a < W && b < w.H && w.cells[b * W + a].slick; })) say('a bridge beside slick moss', seed);
  } else if (w.planks || w.cells.some(c => c.item && c.item.k === 'plank')) say('planks without a bridge', seed);
  if (w.swamp) {
    swamps++; const P = w.swamp; sizes[P.w + 'x' + P.h] = (sizes[P.w + 'x' + P.h] || 0) + 1;
    if (w.rule === 'gloamglass') say('a swamp in the dark', seed);
    let firm = 0; const inP = k => { const x = k % W, y = (k - x) / W; return x >= P.x && y >= P.y && x < P.x + P.w && y < P.y + P.h; };
    w.cells.forEach((c, k) => {
      if (!!c.bog !== inP(k)) say('a swamp mark out of place', seed);
      if (!c.bog) return;
      if (C.bogHidden(c)) { if (c.t === 'floor' && before.has(k)) firm++; return; }
      // in plain sight in a swamp: a find, a blocker or a gloom, and nothing else
      const odd = Object.keys(c).filter(f => c[f] && !['t', 'bog', 'ob', 'crit', 'lock', 'item', 'enemy', 'cleared', 'planKind'].includes(f));
      if (odd.length || !['ob', 'islet', 'floor'].includes(c.t) || [w.start, w.exit, w.plate, w.secret, w.bridge].some(p => p && key(p) === k)) say('something that does not belong in a swamp: ' + (odd[0] || c.t), seed);
      if (c.enemy && (c.enemy.walk || c.enemy.boss || c.enemy.giant)) say('a gloom that does not belong in a swamp', seed);
      if (c.item && (c.item.k === 'plank' || c.item.k === 'lost' || c.item.look)) say('a find that does not belong in a swamp', seed);
    });
    if (firm < 3) say('a swamp with too little firm ground', seed);
    if (w.slick) say('a swamp beside slick moss', seed);
    // played: every tile untested at first, testing only tiles next to where you can stand, with every blocker gone
    const was = w.cells.map(c => [c.t, c.cleared, c.enemy]); w.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; });
    const open = { gateOpen: true, songOpen: true, bridgeOpen: true }, full = C.flood(w, w.start.x, w.start.y, open), st = Object.assign({ bogSeen: {} }, open); w.cells.forEach((c, k) => { if (c.bog && !C.bogHidden(c)) st.bogSeen[k] = 1; });
    let reach = C.flood(w, w.start.x, w.start.y, st); if (reach.size >= full.size) say('a swamp that hides nothing', seed);
    for (let more = true; more;) { more = false; for (const k of reach.keys()) for (const [dx, dy] of C.DIRS) { const x = k % W + dx, y = (k - k % W) / W + dy, j = y * W + x; if (x >= 0 && y >= 0 && x < W && y < w.H && w.cells[j].bog && !st.bogSeen[j]) { st.bogSeen[j] = 1; more = true; } } if (more) reach = C.flood(w, w.start.x, w.start.y, st); }
    if (reach.size !== full.size) say('ground lost in a swamp', seed);
    w.cells.forEach((c, k) => { [c.t, c.cleared, c.enemy] = was[k]; });
  } else if (w.cells.some(c => c.bog)) say('swamp marks without a swamp', seed);
}
console.log({ worlds, bridges, planks, swamps, both, sizes, problems: problems.length });
if (bridges < worlds * 0.2 || swamps < worlds * 0.12 || !both) problems.push('too few crossings');
if (problems.length) { console.log('FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('ALL CHECKS PASSED');
