// Checks that every generated world can be finished with the party's base sparks, playing by the real rules.
const C = require('../src/core.js');
const kinds = Object.keys(C.KINDS);
const rules = {}; let pairs = 0, twinPairs = 0, fireSpreads = 0, songs = 0, gusted = 0, gustNeeded = 0, n = 0, fail = 0, gates = 0, moons = 0, foes = 0, fallback = 0, rares = 0, giftsAsked = 0, giftsPlaced = 0, bosses = 0, held = 0, bossScares = 0, swipes = 0;
const r = C.RNG(42), re = C.RNG(7), errands = {}; let errandsLost = 0, delivered = 0;
const rv = C.RNG(31); let vaults = 0, vaultsAsked = 0;
const ra = C.RNG(89); let relics = 0, relicsAsked = 0;   // keepsake places
const rp = C.RNG(71); let puzzles = 0, puzzlesAsked = 0; const puzzleKinds = {};   // two-step puzzles, asked for in about a third of the worlds
const rl = C.RNG(53); let lockedAsked = 0, lockedMade = 0, locksOpened = 0, locksNeeded = 0;   // locked worlds, from numbers of their own   // treasure vaults, asked for in about half the worlds from numbers of their own
// An errand world asks for its errand in place of star shards: as many as the errand needs, on tiles the planned
// route reaches, and a carry errand's place to take the keepsake on open floor the route reaches too.
function errandProblem(w, e) {
  if (!w.errand) { errandsLost++; return null; }   // the plain fallback world, which keeps its star shards
  if (w.errand.id !== e.id) return 'the wrong errand';
  errands[e.id] = (errands[e.id] || 0) + 1;
  const region = C.planSolve(w), things = w.cells.map((c, k) => [c, k]).filter(([c]) => c.item && c.item.k === 'shard' && !c.item.bonus);
  if (things.some(([c]) => c.item.look !== e.id)) return 'a star shard in an errand world';
  if (things.some(([, k]) => !region.has(k))) return 'an errand thing off the route';
  if (e.id === 'carry') {
    if (things.length !== 1 || w.need !== 2 || !w.drop) return 'a carry errand without one keepsake and one place';
    const d = keyOf(w, w.drop); if (!region.has(d) || w.cells[d].t !== 'floor' || !w.cells[d].drop) return 'the place for the keepsake is off the route';
    if (w.secret && keyOf(w, w.secret) === d) return 'a secret door on the place for the keepsake';
  } else if (things.length !== w.need || w.need !== C.ERRANDS[e.id].n(w.need)) return 'the wrong number of errand things';
  if (e.id === 'lost' && w.need !== 1) return 'more than one lost little';
  if (e.id === 'gather' && things.some(([c]) => c.item.el !== e.el)) return 'berries of the wrong kind';
  return null;
}
const keyOf = (w, p) => p ? p.y * w.W + p.x : -1;
// Checks of each world type's rule that the play-through below does not cover on its own.
function ruleProblem(w) {
  const fixed = [keyOf(w, w.start), keyOf(w, w.exit), keyOf(w, w.plate)];
  if (w.rule === 'tidehollow') {
    // flats exist, never under the start, the portal or the moon plate; the play-through below runs at low tide,
    // which always comes round again
    if (!w.cells.some(c => c.flat)) return 'no flats';
    if (fixed.some(k => k >= 0 && w.cells[k].flat)) return 'a flat under a fixed spot';
  }
  if (w.rule === 'gloamglass') {
    // lamps stand on open floor; and in the dark, walking only to tiles already seen (the creature lights the
    // tiles next to it, with no Glow little) still reaches every tile of the planned route and sees the portal
    if (!w.cells.some(c => c.lamp)) return 'no lamps';
    if (fixed.some(k => k >= 0 && w.cells[k].lamp) || w.cells.some(c => c.lamp && c.t !== 'floor')) return 'a lamp on a fixed spot';
    const region = C.planSolve(w), seen = new Set(), been = new Set(), look = k => { const x = k % w.W, y = (k - x) / w.W; seen.add(k); for (const [dx, dy] of C.DIRS) if (x + dx >= 0 && y + dy >= 0 && x + dx < w.W && y + dy < w.H) seen.add((y + dy) * w.W + x + dx); };
    const s0 = keyOf(w, w.start); been.add(s0); look(s0);
    for (let more = true; more;) { more = false; for (const k of region.keys()) if (!been.has(k) && seen.has(k)) { been.add(k); look(k); more = true; } }
    if ([...region.keys()].some(k => !been.has(k))) return 'part of the route stays dark';
    if (!seen.has(keyOf(w, w.exit))) return 'the portal is never seen';
  }
  if (w.rule === 'cloudspire') {
    // wind pads come in twin pairs on open floor, away from the start, the portal and the moon plate
    const pads = w.cells.map((c, k) => [c, k]).filter(([c]) => c.pad !== undefined);
    if (!pads.length) return 'no wind pads';
    if (pads.some(([c, k]) => w.cells[c.pad].pad !== k || c.t !== 'floor' || fixed.includes(k))) return 'a wind pad without a twin, or on a fixed spot';
    if (w.cut) { gusted++; const st = { gateOpen: true, songOpen: true }, keep = w.cells.map(c => c.pad); w.cells.forEach(c => { delete c.pad; });
      // with every blocker gone but no gusts, count how often the gust is the only way through
      const saved = w.cells.map(c => c.t === 'ob' ? c.cleared : null), foes = w.cells.map(c => c.enemy); w.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; });
      if (!C.flood(w, w.start.x, w.start.y, st).has(keyOf(w, w.exit))) gustNeeded++;
      w.cells.forEach((c, k) => { if (keep[k] !== undefined) c.pad = keep[k]; if (c.t === 'ob') c.cleared = saved[k]; c.enemy = foes[k]; }); }
  }
  if (w.rule === 'emberfall') {
    // thickets stand only on the pillars between paths; fire only ever opens ground, so after the planned route,
    // burning every bramble (and whatever the fire spreads to) must still leave the portal reachable
    if (w.cells.some((c, k) => c.t === 'thicket' && ((k % w.W) % 2 === 0 || Math.floor(k / w.W) % 2 === 0))) return 'a thicket off the pillars';
    const before = w.cells.map(c => [c.t, c.cleared]), planned = C.planSolve(w).size;
    w.cells.forEach((c, k) => { if (c.t === 'ob' && c.ob === 'bramble' && !c.cleared) for (const wave of C.fireFrom(w, k)) for (const a of wave) { const d = w.cells[a]; if (d.t === 'thicket') d.t = 'floor'; else d.cleared = true; } });
    const ok = C.planSolve(w).size >= planned;
    w.cells.forEach((c, k) => { c.t = before[k][0]; c.cleared = before[k][1]; });
    if (!ok) return 'fire closed a way';
    if (w.cells.some((c, k) => c.t === 'ob' && c.ob === 'bramble' && C.fireFrom(w, k).length > 1)) fireSpreads++;
  }
  if (w.rule === 'mossroot') {
    // slick moss on open floor only, never beside anything that can change, and nothing to pick up where you cannot stop
    const live = c => c.t === 'ob' || c.t === 'gate' || c.t === 'door' || !!c.enemy, region = C.planSolve(w);
    if (!w.cells.some(c => c.slick)) return 'no slick moss';
    for (let k = 0; k < w.cells.length; k++) { const c = w.cells[k]; if (!c.slick) continue; const x = k % w.W, y = Math.floor(k / w.W);
      if (c.t !== 'floor' || fixed.includes(k)) return 'slick moss on a fixed spot';
      if (C.DIRS.some(([dx, dy]) => { const a = x + dx, b = y + dy; return a >= 0 && b >= 0 && a < w.W && b < w.H && live(w.cells[b * w.W + a]); })) return 'slick moss beside a blocker';
      if (c.item && !region.has(k)) return 'loot where you can only slide past: ' + c.item.k; }
  }
  if (w.rule === 'stonesong') {
    if (!w.door || !w.song || w.song.length < 2) return 'no song door';
    if (w.cells[keyOf(w, w.door)].t !== 'door') return 'the door is not on the map';
    if (w.song.some(p => fixed.includes(keyOf(w, p)) || w.cells[keyOf(w, p)].t !== 'floor')) return 'a song stone on a fixed spot';
  }
  return null;
}
// A locked world has each lock it asked for once, on a blocker of the planned route: the wide chasm right in front of
// the portal, and each lock the only way through, with every other blocker gone.
function lockProblem(w, locks) {
  if (!w.locks) return null;   // the plain fallback world, which has none
  lockedMade++;
  const at = w.cells.map((c, k) => [c, k]).filter(([c]) => c.lock);
  if (at.length !== locks.length || locks.some(t => !at.some(([c]) => c.lock === t))) return 'the wrong locks';
  for (const [c, k] of at) {
    if (!c.crit) return 'a lock off the route';
    if (c.lock === 'bell' ? !(c.enemy && c.enemy.giant && c.t === 'floor') : !(c.t === 'ob' && c.ob === C.LOCKS[c.lock])) return 'a lock that is not its own blocker';
    if (c.lock === 'seed' && Math.abs(k % w.W - w.exit.x) + Math.abs(Math.floor(k / w.W) - w.exit.y) !== 1) return 'a wide chasm away from the portal';
  }
  // each lock on its own is the only way through: everything else cleared, opened or burnt, and still no way past it
  const st = { gateOpen: true, songOpen: true }, keep = w.cells.map(c => [c.t, c.cleared, c.enemy]);
  for (const [, lk] of at) {
    w.cells.forEach((c, k) => { if (k === lk) return; if (c.t === 'ob') c.cleared = true; else if (c.t === 'thicket') c.t = 'floor'; c.enemy = null; });
    const round = C.flood(w, w.start.x, w.start.y, st).has(keyOf(w, w.exit));
    w.cells.forEach((c, k) => { [c.t, c.cleared, c.enemy] = keep[k]; });
    if (round) return 'a way round a lock';
    locksNeeded++;
  }
  return null;
}
// A treasure vault stands in a wall between two paths (never a pillar or a gust's wall), beside ground the planned
// route reaches, locked with one of the tools; it stays a wall, so the play-through below is the same with it.
// A two-step puzzle stands in a wall between two paths like a vault, never on the vault, and is one the player could
// open: one of the puzzles asked for.
function puzzleProblem(w, ids) {
  if (!w.puzzle) return null;
  const k = keyOf(w, w.puzzle), c = w.cells[k], x = w.puzzle.x, y = w.puzzle.y; puzzles++; puzzleKinds[w.puzzle.id] = (puzzleKinds[w.puzzle.id] || 0) + 1;
  if (c.t !== 'wall' || !c.puzzle || c.puzzle.id !== w.puzzle.id || c.puzzle.step !== 0) return 'a puzzle that is not a wall';
  if (!ids.includes(w.puzzle.id)) return 'a puzzle the player cannot open';
  if (c.vault) return 'a puzzle on the vault';
  if ((x + y) % 2 !== 1) return 'a puzzle on a pillar';
  if (w.cut && keyOf(w, w.cut) === k) return "a puzzle on a gust's wall";
  if (C.nearIn(w, C.planSolve(w), x, y) < 0) return 'a puzzle the route never reaches';
  return null;
}
// A keepsake place stands in a wall like a vault, never on the vault or the puzzle, and is one of those asked for.
function relicProblem(w, ids) {
  if (!w.relic) return null;
  const k = keyOf(w, w.relic), c = w.cells[k], x = w.relic.x, y = w.relic.y; relics++;
  if (c.t !== 'wall' || !c.relic || c.relic.id !== w.relic.id || c.relic.done) return 'a keepsake place that is not a wall';
  if (!ids.includes(w.relic.id)) return 'a keepsake place the player cannot use';
  if (c.vault || c.puzzle) return 'a keepsake place on the vault or the puzzle';
  if ((x + y) % 2 !== 1) return 'a keepsake place on a pillar';
  if (C.nearIn(w, C.planSolve(w), x, y) < 0) return 'a keepsake place the route never reaches';
  return null;
}
function vaultProblem(w) {
  if (!w.vault) return null;
  const k = keyOf(w, w.vault), c = w.cells[k], x = w.vault.x, y = w.vault.y; vaults++;
  if (c.t !== 'wall' || !c.vault || c.vault.tool !== w.vault.tool) return 'a vault that is not a wall';
  if (!C.VAULT_TOOLS.includes(w.vault.tool)) return 'a vault with no tool to open it';
  if ((x + y) % 2 !== 1) return 'a vault on a pillar';
  if (w.cut && keyOf(w, w.cut) === k) return "a vault on a gust's wall";
  if (C.nearIn(w, C.planSolve(w), x, y) < 0) return 'a vault the route never reaches';
  return null;
}
// A wild world (4.4.18) is nine by thirteen, with one rest spot on bare floor the planned route reaches, away from the start.
let wilds = 0, rests = 0;
// A shaped world (4.4.30) keeps to its outline: every tile outside it is open air with nothing set in it, every room inside
// it is part of the maze, and the play-through below finishes it like any other world.
const rsh = C.RNG(113), shapes = {}; let shapesLost = 0;
function shapeProblem(w, id) {
  if (!w.shape) { shapesLost++; return null; }   // the plain fallback world, which is a rectangle
  const S = id === 'great' ? C.greatShape(w.seed) : C.SHAPES[id]; if (id === 'great' && (S.rooms < 42 || S.rooms > 58 || !w.rest)) return 'a great world that is not great';
  if (w.shape !== id || w.W !== S.W || w.H !== S.H || (!w.errand && w.need !== S.need)) return 'the wrong shape';
  shapes[id] = (shapes[id] || 0) + 1;
  for (let k = 0; k < w.cells.length; k++) { const c = w.cells[k], x = k % w.W, y = (k - x) / w.W, inside = S.in(x, y);
    if (!inside && (!c.out || c.t !== 'wall' || Object.keys(c).some(f => f !== 't' && f !== 'out' && c[f]))) return 'something set in the open air';
    if (inside && c.out) return 'open air inside the outline';
    if (inside && x % 2 === 0 && y % 2 === 0 && c.t === 'wall') return 'a room the maze never reached'; }
  if (!S.in(w.start.x, w.start.y) || !S.in(w.exit.x, w.exit.y)) return 'the start or the portal outside the outline';
  return null;
}
function wildProblem(w) {
  wilds++;
  if (w.W !== 9 || w.H !== 13) return 'a wild world that is not nine by thirteen';
  const spots = w.cells.map((c, k) => [c, k]).filter(([c]) => c.rest);
  if (spots.length !== 1 || !w.rest || keyOf(w, w.rest) !== spots[0][1]) return 'not one rest spot';
  rests++;
  const [c, k] = spots[0], region = C.planSolve(w);
  if (c.t !== 'floor' || c.item || c.enemy || c.lamp || c.pad !== undefined || !region.has(k)) return 'a rest spot off the route or under something';
  if (Math.abs(w.rest.x - w.start.x) + Math.abs(w.rest.y - w.start.y) < 4) return 'a rest spot by the start';
  return null;
}
// 6,000 worlds as a first generation sees them, then 3,000 deeper ones for later generations (DEEP in core.js), whose
// littles have grown and carry more sparks.
const deepStats = C.DEEP.map(() => ({ n: 0, crit: 0, foes: 0, hearts: 0, bosses: 0, most: 0 }));
for (let t = 0; t < 15000; t++) {
  const great = t >= 13500;   // and 1,500 great worlds (4.4.32), last of all
  const shape = great ? 'great' : t >= 10500 ? rsh.pick(C.SHAPE_IDS) : undefined;   // after 3,000 shaped worlds (4.4.30)
  const deep = t < 6000 ? 0 : t < 9000 ? 1 + (t % 2) : t % 3, wild = t >= 9000 && !shape;   // and 1,500 wild worlds (4.4.18), last so the others stay as they were
  const size = wild || great ? 'wild' : r.pick(['nook', 'vale', 'realm']), q = deep ? r.int(15, 40) : r.int(0, 14), ps = r.int(1, 3);
  const party = []; for (let i = 0; i < ps; i++) { const kind = r.pick(kinds), kind2 = r.chance(0.2) ? r.pick(kinds.filter(k => k !== kind)) : undefined; party.push({ kind, kind2, max: 3 + (kind === 'stone' || kind2 === 'stone' ? 1 : 0), sp: 0 }); }
  if (deep) party.forEach(p => { p.max += r.int(0, 2); });   // grown-up littles
  const rare = !wild && r.chance(0.2) && !shape, gifts = ['a', 'b', 'c'].slice(0, r.int(0, 3)), noRule = r.chance(0.15), noPair = r.chance(0.15);   // a gentle start holds rules and pairs back
  // a journey errand in some of the worlds, rolled from numbers of its own so the other worlds stay as they were
  const errand = !rare && re.chance(0.4) ? { id: re.pick(C.ERRAND_IDS), el: re.pick(C.ELS) } : null;
  const vaultAsked = rv.chance(0.5), puzzleAsked = rp.chance(0.35), relicAsked = ra.chance(0.35), relicIds = relicAsked ? (ra.chance(0.3) ? [ra.pick(C.RELIC_IDS)] : C.RELIC_IDS) : undefined, puzzleIds = puzzleAsked ? (rp.chance(0.3) ? [rp.pick(C.PUZZLE_IDS)] : C.PUZZLE_IDS) : undefined;
  const locks = !rare && !shape && rl.chance(0.15) ? rl.shuffle(C.LOCK_TOOLS.slice()).slice(0, rl.int(1, 2)) : undefined;
  const w = C.genWorld(r.int(1, 2 ** 31 - 1), party, q, rare ? 'realm' : size, r.pick(C.BIOMES).id, { eggOk: true, rare, gifts, twin: 0.2, fly: party.some(p => p.kind === 'gale'), noRule, noPair, deep, errand, secret: errand ? true : undefined, vault: vaultAsked ? 1 : undefined, vaultTools: vaultAsked && rv.chance(0.5) ? [rv.pick(C.VAULT_TOOLS)] : undefined, locks, puzzle: puzzleAsked ? 1 : undefined, puzzles: puzzleIds, relic: relicAsked ? 1 : undefined, relics: relicIds, shape });
  if (w && errand) { const bad = errandProblem(w, errand); if (bad) { fail++; console.log('ERRAND', errand.id, bad); continue; } }
  if (w && noRule && w.rule) { fail++; console.log('a rule in a world that holds rules back'); }
  if (w && noPair && w.cells.some(c => c.t === 'ob' && C.PAIRS[c.ob])) { fail++; console.log('a pair blocker in a world that holds pairs back'); }
  if (w && (noRule || noPair)) held++;
  if (w) { rares += rare ? 1 : 0; giftsAsked += gifts.length; giftsPlaced += w.gifts || 0; if (rare && !w.cells.some(c => c.enemy && c.enemy.boss)) { fail++; console.log('rare world without boss'); } }
  // a rare portal promises a twin egg: it is there, on a tile the planned route reaches
  if (w && rare) { const reach = C.planSolve(w); if (!w.cells.some((c, k) => c.item && c.item.k === 'egg' && c.item.twin && reach.has(k))) { fail++; console.log('rare world without a twin egg on the way'); } }
  n++;
  if (!w) { fail++; console.log('no world', size, q, party.map(p => p.kind)); continue; }
  { const d = deepStats[deep], crit = w.cells.filter(c => c.crit && c.t === 'ob' && !c.lock).length, boss = w.cells.find(c => c.enemy && c.enemy.boss); d.n++; d.crit += crit; d.most = Math.max(d.most, crit); d.foes += w.cells.some(c => c.crit && c.enemy && !c.enemy.boss && !c.lock) ? 1 : 0; if (boss) { d.bosses++; d.hearts = Math.max(d.hearts, boss.enemy.tough); }
    if (crit > C.DEEP[deep].gates || (boss && boss.enemy.tough > C.DEEP[deep].hearts)) { fail++; console.log('deeper than its depth allows', deep, crit, boss && boss.enemy.tough); } }
  if (w && locks) { lockedAsked++; const bad = lockProblem(w, locks); if (bad) { fail++; console.log('LOCK', bad); continue; } }
  if (relicAsked && !rare) { relicsAsked++; const bad = relicProblem(w, relicIds); if (bad) { fail++; console.log('RELIC', bad); continue; } }
  if (puzzleAsked && !rare) { puzzlesAsked++; const bad = puzzleProblem(w, puzzleIds); if (bad) { fail++; console.log('PUZZLE', bad); continue; } }
  if (vaultAsked && !rare) { vaultsAsked++; const bad = vaultProblem(w); if (bad) { fail++; console.log('VAULT', bad); continue; } }
  if (shape) { const bad = shapeProblem(w, shape); if (bad) { fail++; console.log('SHAPE', shape, bad); continue; } }
  if (wild) { const bad = wildProblem(w); if (bad) { fail++; console.log('WILD', bad); continue; } }
  if (w.rule) { rules[w.rule] = (rules[w.rule] || 0) + 1; const bad = ruleProblem(w); if (bad) { fail++; if (fail < 6) console.log('RULE', w.rule, bad); continue; } }
  party.forEach(p => p.sp = p.max);
  const st = { gateOpen: false }; let shards = 0, won = false, carried = false;
  for (let guard = 0; guard < 80 && !won; guard++) {
    const prev = C.flood(w, w.start.x, w.start.y, st); let ch = false;
    for (const k of prev.keys()) { const c = w.cells[k]; if (c.item) { if (c.item.k === 'shard' && !c.item.bonus) shards++; if (c.item.look === 'carry') carried = true; if (c.item.k === 'dew') party.forEach(p => p.sp = Math.min(p.max, p.sp + 1)); c.item = null; } }
    if (w.rule === 'mossroot') {   // slides are one-way: from every tile reached so far, the start must still be reachable
      const s0 = keyOf(w, w.start); if ([...prev.keys()].some(k => !C.flood(w, k % w.W, Math.floor(k / w.W), st).has(s0))) { console.log('STRANDED'); break; }
    }
    if (carried && w.drop && prev.has(keyOf(w, w.drop))) { carried = false; shards++; delivered++; }   // the keepsake is carried to its place
    if (prev.has(w.exit.y * w.W + w.exit.x) && shards >= w.need) { won = true; break; }
    if (w.plate && !st.gateOpen && prev.has(w.plate.y * w.W + w.plate.x)) { st.gateOpen = true; ch = true; }
    if (w.song && !st.songOpen && w.song.every(p => prev.has(keyOf(w, p)))) {
      // the stones must be rung in their order: each one reachable from the last without stepping on another
      const ks = w.song.map(p => keyOf(w, p)); let ok = true;
      for (let i = 0; i + 1 < ks.length && ok; i++) ok = C.flood(w, ks[i] % w.W, Math.floor(ks[i] / w.W), st, new Set(ks.filter((_, j) => j !== i && j !== i + 1))).has(ks[i + 1]);
      if (ok) { st.songOpen = true; ch = true; songs++; } else { console.log('SONG ORDER'); break; }
    }
    w.cells.forEach((c, k) => {
      if (!c.crit || ch) return; const x = k % w.W, y = (k - x) / w.W;
      if (C.nearIn(w, prev, x, y) < 0) return;
      if (c.lock && ((c.t === 'ob' && !c.cleared) || c.enemy)) { if (c.t === 'ob') c.cleared = true; else c.enemy = null; ch = true; locksOpened++; return; }   // the tool kept for it
      if (c.t === 'ob' && !c.cleared && C.PAIRS[c.ob]) {
        // two littles of the pair's main kinds pay a spark each, or a twin with both kinds pays two
        const [A, B] = C.PAIRS[c.ob].pair, a = party.filter(p => p.kind === A && p.sp >= 1).sort((x, y) => y.sp - x.sp)[0], b = party.filter(p => p.kind === B && p.sp >= 1).sort((x, y) => y.sp - x.sp)[0];
        const t = party.find(p => p.kind2 && [A, B].every(k => k === p.kind || k === p.kind2) && p.sp >= 2);
        if (a && b) { a.sp--; b.sp--; c.cleared = true; ch = true; pairs++; } else if (t) { t.sp -= 2; c.cleared = true; ch = true; pairs++; twinPairs++; }
      }
      else if (c.t === 'ob' && !c.cleared) { const p = party.filter(p => C.KINDS[p.kind].clears === c.ob && p.sp >= 1).sort((a, b) => a.sp - b.sp)[0]; if (p) { p.sp--; c.cleared = true; ch = true; gates++; } }
      else if (c.enemy && c.enemy.boss) { let ok = true; if (party.some(p => C.scared(c.enemy, p.kind))) bossScares++; // the boss swipes back: after each strike it survives, the little it eyes goes dizzy and sits out the next strike,
        // unless it struck itself or nobody else could strike next. Striking is greedy, by most sparks.
        const can = (p, not) => p !== not && !p.dizzy && !C.scared(c.enemy, p.kind) && p.sp >= 1; let eye = r.pick(party);
        while (c.enemy.tough > 0) { const p = party.filter(p => can(p)).sort((a, b) => b.sp - a.sp)[0]; if (!p) { ok = false; break; } party.forEach(z => { z.dizzy = false; }); p.sp--; c.enemy.tough -= C.GLOOMS[c.enemy.g].weak === p.kind ? 2 : 1;
          if (c.enemy.tough > 0) { if (eye !== p && party.some(z => can(z, eye))) { eye.dizzy = true; swipes++; } const o = party.filter(z => z !== eye); eye = o.length ? r.pick(o) : eye; } }
        party.forEach(z => { z.dizzy = false; }); if (ok) { c.enemy = null; ch = true; bosses++; } }
      else if (c.enemy) { if (C.scared(c.enemy, c.planKind)) { console.log('the little planned to chase a gloom off is scared of it'); return; } const p = party.filter(p => p.kind === c.planKind).sort((a, b) => b.sp - a.sp).find(p => p.sp >= C.fightCost(c.enemy, p.kind)); if (p) { p.sp -= C.fightCost(c.enemy, p.kind); c.enemy = null; ch = true; foes++; } }
    });
    if (!ch) break;
  }
  if (w.gate) moons++;
  if (!won) { fail++; if (fail < 6) console.log('UNSOLVED', size, q, party.map(p => p.kind + p.sp), 'shards', shards, '/', w.need); }
}
console.log('pair blockers cleared', pairs, 'of them by a twin alone', twinPairs);
console.log('rules', rules, 'song doors opened', songs, 'gust worlds with a cut', gusted, 'where only a gust gets through', gustNeeded, 'fire worlds where a fire can spread', fireSpreads);
console.log('by depth', deepStats.map((d, i) => ({ depth: i, worlds: d.n, blockersOnTheWay: +(d.crit / d.n).toFixed(2), most: d.most, withGloom: +(d.foes / d.n).toFixed(2), mostHearts: d.hearts })));
if (!(deepStats[1].crit / deepStats[1].n > deepStats[0].crit / deepStats[0].n && deepStats[2].most > deepStats[0].most && deepStats[2].hearts > deepStats[0].hearts)) { fail++; console.log('deeper worlds are not deeper'); }
console.log('shaped worlds', shapes, 'that fell back to a plain world', shapesLost);
if (C.SHAPE_IDS.some(id => !shapes[id]) || shapesLost > 150 || !(shapes.great > 1400)) { fail++; console.log('shaped worlds do not hold their shape'); }
console.log('errands', errands, 'keepsakes carried home', delivered, 'errand worlds that fell back to star shards', errandsLost);
if (C.ERRAND_IDS.some(id => !errands[id])) { fail++; console.log('an errand never came up'); }
console.log('locked worlds', lockedMade, 'of', lockedAsked, 'asked for', 'locks opened', locksOpened, 'locks that were the only way through', locksNeeded);
if (lockedMade < lockedAsked * 0.95 || !locksNeeded) { fail++; console.log('locked worlds do not hold'); }
console.log('treasure vaults', vaults, 'in', vaultsAsked, 'worlds that asked for one');
console.log('keepsake places', relics, 'in', relicsAsked, 'worlds that asked for one');
if (relics < relicsAsked * 0.8) { fail++; console.log('too few keepsake places'); }
console.log('two-step puzzles', puzzles, 'in', puzzlesAsked, 'worlds that asked for one', puzzleKinds);
if (puzzles < puzzlesAsked * 0.8 || C.PUZZLE_IDS.some(id => !puzzleKinds[id])) { fail++; console.log('too few puzzles'); }
if (vaults < vaultsAsked * 0.8) { fail++; console.log('too few vaults'); }
console.log({ worlds: n, fail, gates, moons, foes, rares, bosses, bossScares, swipes, giftsAsked, giftsPlaced, held });
// Fewer eggs and tools: an ordinary world holds an egg about one quest in six, the first world always holds one, and a
// chest holds a tool about 25% of the time instead of 45% when 3 or more of that tool are held.
{
  const rq = C.RNG(97); let eggs = 0, firsts = 0, toolsNone = 0, toolsPlenty = 0, chests = 0; const N = 3000;
  const all = { seed: 5, lantern: 5, key: 5, bell: 5 };
  for (let i = 0; i < N; i++) {
    const party = [0, 1, 2].map(() => ({ kind: kinds[rq.int(0, 5)], max: 4 })), seed = rq.int(1, 2 ** 31 - 1), b = rq.pick(C.BIOMES).id;
    const w = C.genWorld(seed, party, 10, 'vale', b, { eggOk: true }), w0 = C.genWorld(seed, party, 0, 'vale', b, { eggOk: true });
    const w5 = C.genWorld(seed, party, 10, 'vale', b, { eggOk: true, held: all });
    eggs += w.cells.filter(c => c.item && c.item.k === 'egg').length; if (w0.cells.some(c => c.item && c.item.k === 'egg')) firsts++;
    for (const c of w.cells) if (c.item && c.item.k === 'chest') { chests++; if (c.item.tool) toolsNone++; }
    for (const c of w5.cells) if (c.item && c.item.k === 'chest' && c.item.tool) toolsPlenty++;
  }
  console.log('wild worlds', wilds, 'with a rest spot', rests); console.log('eggs per ordinary world', (eggs / N).toFixed(3), 'first worlds with an egg', firsts, 'of', N, 'chests with a tool', (toolsNone / chests).toFixed(3), 'with plenty held', (toolsPlenty / chests).toFixed(3));
  if (eggs / N < 0.12 || eggs / N > 0.22) { fail++; console.log('ordinary worlds do not hold an egg about one quest in six'); }
  if (firsts < N * 0.98) { fail++; console.log('the first world does not always hold an egg'); }
  if (Math.abs(toolsNone / chests - 0.45) > 0.04 || Math.abs(toolsPlenty / chests - 0.25) > 0.04) { fail++; console.log('chests do not hold tools as they should'); }
}
if (!swipes) { fail++; console.log('no boss ever swiped'); }
if (!bossScares) { fail++; console.log('no boss ever scared anyone'); }
process.exit(fail ? 1 : 0);
