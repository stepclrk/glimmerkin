/* ===== Quest: a generated world, walked tile by tile ===== */
const BRIGHT = 2;   // stardust for each spark still unspent when the party steps through the portal
const FX_HUE = { wide: 120, moonlock: 46, bramble: 22, water: 195, boulder: 262, chasm: 120, storm: 210, shadow: 48, fog: 200, ruin: 110, crystal: 280 };
const ITEM_NAME = it => it.look === 'lost' ? 'A lost ' + KINDS[it.el].species : it.look === 'gather' ? BERRY[it.el] + ' for the errand' : it.look === 'bloom' ? 'A sleeping ' + FLOWERS[it.el].name : it.look === 'carry' ? (CARRY_THINGS[it.thing] || CARRY_THINGS[0]).name.replace(/^a /, 'A ') : it.k === 'shard' ? (it.bonus ? 'Bonus shard' : 'Star shard') : it.k === 'berry' ? BERRY[it.el] : it.k === 'dew' ? 'Dewdrop' : it.k === 'plank' ? 'A plank for the bridge' : it.k === 'egg' ? (it.twin ? 'Twin egg' : 'Mystery egg') : it.k === 'gift' ? thingName(it.id) : 'Treasure chest';
const ITEM_ICON = it => it.look ? 'errand:' + it.look + ':' + (it.el || 'bloom') + ':' + (it.thing || 0) : it.k === 'berry' ? 'berry:' + it.el : it.k === 'egg' ? (it.twin ? 'thing:egg:twin' : 'egg:' + it.hue) : it.k === 'shard' ? 'shard' : it.k === 'dew' ? 'dew' : it.k === 'plank' ? 'plank' : it.k === 'gift' ? 'thing:' + it.id : 'portal';

/* The world a portal opens for this party, as things stand: used to set out, and by the observatory to look ahead. */
function questWorld(portal, party) {
  const B = BIOMES.find(b => b.id === portal.biome) || BIOMES[0], can = new Set(); party.forEach(l => kindsOf(l).forEach(k => can.add(k)));
  const side = portal.region || portal.road, flier = l => kindsOf(l).includes('gale') || l.charm === 'feather';
  return genWorld(portal.seed, party.map(l => ({ kind: l.kind, kind2: l.kind2, max: maxSparks(l) })), S.quests, portal.rare ? 'realm' : portal.size === 'great' ? 'wild' : portal.size, B.id, { shape: portal.rare || portal.locked || portal.size === 'wild' ? undefined : portal.size === 'great' ? 'great' : portal.shape, eggOk: !portal.road && eggRoom() > 0 || (!!portal.rare && !side), rare: !!portal.rare, gifts: portal.road ? [] : rollGifts(portal, B), can: [...can], fly: party.some(flier), held: S.tools, twin: S.quests >= 3 ? 0.15 : 0, noRule: !unlocked('rules'), noPair: !unlocked('together'), deep: worldDepth(), secret: unlocked('bonus') && !side && (portal.secret || true), errand: portal.road ? null : journeyErrand(portal), vault: portal.locked ? 1 : S.quests >= VAULT_FROM && !side, vaultTools: Object.keys(TOOLS).filter(k => (S.tools[k] || 0) - (portal.locked && portal.needs.includes(k) ? 1 : 0) > 0), locks: portal.locked ? portal.needs : undefined, puzzle: S.quests >= PUZZLE_FROM && !side, puzzles: puzzlesFor(portal, party.some(flier)), relic: S.quests >= RELIC_FROM && !side, relics: relicsFor(), trial: trialsOpen() && !side, movers: movesOpen(), twoWays: twoWaysOpen(), weather: weatherOpen(), crossings: crossingsOpen() && !portal.locked && !portal.region });
}
function startQuest(portal) {
  const p = S.pet, party = partyLittles(), leg = (portal.road || 0) > 1;   // the long road's later worlds (4.4.33) cost no Rest
  if (!leg && p.rest < TRAVEL_REST) { toast(p.name + ' is too tired to travel.'); return; }
  if (portal.region) { if (!heartOpen() || portal.biome !== regionBiome(S.reg.i).id) return; }
  else if (portal.rare) { if (S.maps < 3) return; S.maps = 0; S.j.rare = (S.j.rare || 0) + 1; }
  else if (portal.locked) { const miss = portal.needs.filter(t => !(S.tools[t] > 0)); if (miss.length) { toast('This world needs ' + miss.map(t => 'a ' + TOOLS[t].name.toLowerCase()).join(' and ') + '. The trader sells them.', 4200); return; } S.portals.locked = null; S.j.locked = (S.j.locked || 0) + 1; }
  if (!leg) p.rest -= 25; const B = BIOMES.find(b => b.id === portal.biome) || BIOMES[0], set = fullSet(B.id) ? 1 : 0, tower = built('tower') ? 1 : 0, bonus = (p.joy >= 60 ? 1 : 0) + set + tower;
  const can = new Set(); party.forEach(l => kindsOf(l).forEach(k => can.add(k)));
  const flier = l => kindsOf(l).includes('gale') || l.charm === 'feather';
  const world = questWorld(portal, party);
  world.name = portal.name; const sk = world.start.y * world.W + world.start.x; S.j.biomes[B.id] = (S.j.biomes[B.id] || 0) + 1; if (S.pet.visits) S.pet.visits[B.id] = (S.pet.visits[B.id] || 0) + 1;
  Q = {
    world, B, rare: !!portal.rare, region: !!portal.region, today: portal.today || 0, px: world.start.x, py: world.start.y, fx: world.start.x, fy: world.start.y, trail: [sk, sk, sk, sk],
    lits: party.map((l, i) => ({ l, L: lookOf(l), i, kinds: kindsOf(l), fly: flier(l), ring: l.charm === 'ring', x: world.start.x, y: world.start.y, sp: maxSparks(l) + bonus, max: maxSparks(l) + bonus, busy: false, stationed: false, acts: 0, lift: 0 })),
    gateOpen: false, gateLatched: false, rally: p.belly >= 60, full: p.belly >= 60, rallyWhy: p.belly >= 60 ? '' : 'Rally needs a Belly of 60 or more when you set out.', loot: { dust: 0, berries: {}, eggs: [], shards: 0 }, found: [], busy: false, done: false, walkTok: 0, walking: false, nextWalk: null, sel: null, acted: false,
    errand: world.errand || null, carry: false, lost: null, locked: !!portal.locked, kept: Object.fromEntries((world.locks || []).map(t => [t, 1])),
    basket: leg ? [] : basketSetOut(), seer: can.has('glow'), dbl: can.has('bloom'), dew2: can.has('tide'), clover: party.some(l => l.charm === 'clover'), fetchN: 0, petHop: 0, petMoodT: 0, stat: null, ts: 40, ox: 0, oy: 0, look: petLook(p), motes: [], bag: null
  };
  if (portal.road) roadLeg(Q, portal); ruleStart(Q); moversStart(Q); twoWaysStart(Q); weatherStart(Q); crossStart(Q); potQuestStart(Q); Q.eye = world.cells.some(c => c.enemy && c.enemy.boss) ? bossEye(Q, null) : null;
  for (let i = 0; i < (REDUCED ? 4 : 12); i++) Q.motes.push({ ax: Math.random() * TAU, ay: Math.random() * TAU, sx: rnd(0.1, 0.4), sy: rnd(0.1, 0.4) });
  scene = 'quest'; buildQuestBar(); updateQuestHud(); setSceneUI(); save();
  if (portal.region) { toast('The heart of ' + B.name + '. Something large is waiting near the way out.', 4200); sfx('roar'); }
  else if (portal.rare) { toast('The map burns away. Something large is waiting near the way out.', 4200); sfx('roar'); }
  else if (portal.road) roadHello(Q, bonus);
  else if (bonus) { const why = [p.joy >= 60 ? 'High spirits' : '', set ? 'your full ' + B.name + ' set' : '', tower ? 'the lantern tower' : ''].filter(Boolean), n = ['an extra spark', 'two extra sparks', 'three extra sparks'][bonus - 1];
    toast(set && why.length === 1 ? 'Your full ' + B.name + ' set of decorations: every little carries an extra spark here.' : why.join(why.length > 2 ? ', ' : ' and ').replace(/, (?=[^,]*$)/, ' and ').replace(/^./, m => m.toUpperCase()) + ': every little carries ' + n + '.', 3600); }
  if (Q.errand) setTimeout(() => { if (Q && Q.world === world && scene === 'quest') toast('Journey errand: ' + errandTitle(Q.errand) + '. ' + errandLeft(Q), 4200); }, bonus ? 3400 : 300);
  if (Q.rule && (S.j.rules[B.id] = (S.j.rules[B.id] || 0) + 1) <= 3) setTimeout(() => { if (Q && Q.world === world && scene === 'quest') toast(RULES[Q.rule].intro + ' Tap ' + RULES[Q.rule].name.toLowerCase() + ' at the top to learn more.', 4800); }, portal.rare || bonus ? 3400 : Q.errand ? 4700 : 300);
}
function layoutQuest() {
  if (!Q) return; const w = Q.world, ah = VH - topIn - botIn - 20;
  Q.ts = Math.max(24, Math.floor(Math.min((VW - 16) / w.W, ah / w.H, 76))); Q.ox = Math.round((VW - Q.ts * w.W) / 2); Q.oy = Math.round(topIn + 10 + (ah - Q.ts * w.H) / 2);
  if (wildLayout(Q, ah)) return;   // a world bigger than the screen scrolls (4.4.18)
  Q.scroll = null; const sc = Q.stat || (Q.stat = document.createElement('canvas')); sc.width = cv.width; sc.height = cv.height;
  const c = sc.getContext('2d'), B = Q.B, ts = Q.ts; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, B.bg[0]); g.addColorStop(1, B.bg[1]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  glow(c, VW * 0.2, VH * 0.3, VW * 0.7, B.accent[0], B.accent[1], B.accent[2], 0.1); glow(c, VW * 0.85, VH * 0.75, VW * 0.6, B.fl[0], 60, 50, 0.14);
  if (Q.rare) { const rs = RNG(w.seed); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,245,220,' + (0.25 + rs.f() * 0.6) + ')'; c.beginPath(); c.arc(rs.f() * VW, rs.f() * VH, 0.6 + rs.f() * 1.4, 0, TAU); c.fill(); } }
  if (w.shape) shapeGround(c, Q);   // a shaped world (4.4.30) stands by itself in the open: no scenery beyond its outline
  for (let y = -2; y <= w.H + 1; y++) for (let x = -2; x <= w.W + 1; x++) {
    const out = x < 0 || y < 0 || x >= w.W || y >= w.H, X = Q.ox + x * ts, Y = Q.oy + y * ts;
    if (w.shape && (out || w.cells[y * w.W + x].out)) continue;
    if (out) { c.globalAlpha = Q.rare ? 0.3 : 0.55; drawWall(c, X, Y, ts, B, w.seed + x * 131 + y * 17); c.globalAlpha = 1; continue; }
    const cell = w.cells[y * w.W + x];
    if (cell.t === 'wall') drawWall(c, X, Y, ts, B, w.seed + x * 131 + y * 17);
    else if (cell.t === 'floor') drawFloor(c, X, Y, ts, B, w.seed + y * w.W + x);
  }
}
/* The ground under a shaped world: a soft dark plate the shape of its outline, and a ring's lake in the middle. */
function shapeGround(c, q, ox, oy) {
  const w = q.world, ts = q.ts, B = q.B; if (ox === undefined) { ox = q.ox; oy = q.oy; }
  for (const [grow, col] of [[ts * 0.2, 'rgba(0,0,0,.22)'], [ts * 0.09, hsl(B.wc[0], B.wc[1] * 0.5, Math.max(6, B.wc[2] * 0.3), 0.9)]]) {
    c.fillStyle = col; for (let k = 0; k < w.cells.length; k++) { if (w.cells[k].out) continue; const x = k % w.W, y = (k - x) / w.W; rrect(c, ox + x * ts - grow, oy + y * ts - grow * 0.6, ts + grow * 2, ts + grow * 2, ts * 0.3); c.fill(); }
  }
  if (w.shape === 'ring') {
    const cx = ox + w.W * ts / 2, cy = oy + w.H * ts / 2, R = ts * 1.36, g = c.createRadialGradient(cx, cy - R * 0.2, 2, cx, cy, R); g.addColorStop(0, hsl(196, 60, 52)); g.addColorStop(1, hsl(202, 58, 30));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(210,240,255,.45)'; c.lineWidth = Math.max(1, ts * 0.04); c.stroke();
    const r = RNG(w.seed ^ 0x1a4e); for (let i = 0; i < 3; i++) { const a = r.f() * TAU, d = R * (0.25 + r.f() * 0.45), px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d; c.fillStyle = hsl(118, 42, 42); c.beginPath(); c.ellipse(px, py, ts * 0.2, ts * 0.14, a, 0.5, TAU - 0.2); c.lineTo(px, py); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const px = cx - R * 0.4 + i * R * 0.3, py = cy - R * 0.3 + i * R * 0.28; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + ts * 0.1, py - ts * 0.06, px + ts * 0.2, py); c.stroke(); }
  }
}
const sizeLabel = w => w.shape === 'great' ? GREAT.label + ' world' : w.shape && SHAPES[w.shape] ? SHAPES[w.shape].label + ' world' : SIZES[w.size].label;
const qKey = (x, y) => y * Q.world.W + x;
const qXY = k => { const x = k % Q.world.W; return [x, (k - x) / Q.world.W]; };
const cellMid = (x, y) => [Q.ox + (x + 0.5) * Q.ts, Q.oy + (y + 0.5) * Q.ts];

function drawQuest(dt) {
  const c = ctx, q = Q, w = q.world, ts = q.ts, B = q.B;
  if (q.scroll) wildFrame(c, q, dt); else c.drawImage(q.stat, 0, 0, VW, VH); if (q.rule) ruleTick(q, dt); if (q.wand || q.rolls) moversTick(q, dt); if (q.wx) weatherTick(q, dt);
  const awake = q.loot.shards >= w.need, ents = [], badges = [];
  q.hintT = (q.hintT === undefined ? 3 : q.hintT) - dt; if (q.hintT <= 0 && !q.done) { q.hintT = 0.4; refreshHints(q); }   // which tools would help, every moment or so, once the start's toasts have passed
  for (let k = 0; k < w.cells.length; k++) {
    const cell = w.cells[k], x = k % w.W, y = (k - x) / w.W, X = q.ox + x * ts, Y = q.oy + y * ts;
    if (cell.bog) drawBog(c, X, Y, ts, T, q.bogSeen && !q.bogSeen[k] ? 0 : cell.t === 'wall' ? 2 : cell.t === 'islet' ? 0 : 1, k, cell.t === 'wall'); else if (cell.t === 'bridge') drawBridge(c, X, Y, ts, T, q.bridgeOpen, x % 2 === 1, q.mendT);
    if (cell.t === 'ob') drawOb(c, cell.ob, X, Y, ts, T, cell.cleared, w.seed + k, B);
    else if (cell.t === 'gate') drawGate(c, X, Y, ts, T, q.gateOpen, B, w.seed + k);
    if (cell.lock && ((cell.t === 'ob' && !cell.cleared) || cell.enemy)) badges.push([X + ts * 0.84, Y + ts * 0.1, 'tool:' + cell.lock]);
    if (cell.relic) { drawRelic(c, X, Y, ts, T, cell.relic.id, cell.relic.done); if (!cell.relic.done) badges.push([X + ts * 0.84, Y + ts * 0.1, cell.relic.id === 'song' ? 'chime' : 'star']); }
    if (cell.puzzle) { const P = cell.puzzle; drawPuzzle(c, X, Y, ts, T, P.id, P.step); if (P.step < 2) badges.push([X + ts * 0.84, Y + ts * 0.1, puzzleBadge(P)]); }
    if (cell.trial) { drawTrialArch(c, X, Y, ts, T, cell.trial); if (!cell.trial.done && !cell.trial.sealed) badges.push([X + ts * 0.84, Y + ts * 0.1, 'star']); }
    if (cell.rune) { const R = trialOf(q); drawRuneStone(c, X, Y, ts, T, R && R.found && R.found.includes(cell.rune)); }
    if (cell.rest) drawRestSpot(c, X, Y, ts, T, q.rested);
    if (cell.hole) drawHole(c, X, Y, ts, T);
    if (cell.puddle) drawPuddle(c, X, Y, ts, T, B, w.seed + k); else if (cell.hollow && q.wx && q.wx.id === 'rain') drawHollow(c, X, Y, ts, T);
    if (cell.enemy && cell.enemy.walk) drawBeat(c, q, k, ts, T);
    if (cell.vault) { drawVault(c, X, Y, ts, T, cell.vault.open); if (!cell.vault.open) badges.push([X + ts * 0.84, Y + ts * 0.1, 'tool:' + cell.vault.tool]); }
    if (q.rule) drawRuleCell(c, q, cell, k, X, Y, ts);
    let iy = Y + ts * 0.5;
    if (cell.t === 'islet') iy = drawIslet(c, X, Y, ts, T, B) - ts * 0.14;
    if (w.plate && w.plate.x === x && w.plate.y === y) drawPlate(c, X, Y, ts, T, q.gateOpen);
    if (w.exit.x === x && w.exit.y === y) drawPortal(c, X, Y, ts, T, awake);
    if (cell.quick) drawQuick(c, X, Y, ts, T, awake);
    if (cell.drop) drawErrandPlace(c, X, Y, ts, T, q.loot.shards >= w.need ? q.errand : null, q.carry);
    if (cell.woke) drawFlower(c, cell.woke, X + ts / 2, Y + ts * 0.86, ts * 0.8, T, 3);
    if (w.secret && !q.secretUsed && w.secret.x === x && w.secret.y === y) drawSecretDoor(c, X, Y, ts, T);
    if (cell.item) drawItem(c, cell.item, X + ts / 2, iy, ts, T);
    if (cell.enemy) { const e = cell.enemy, sh = cell.shake ? Math.sin(T * 60) * 3 : 0, mx = (e.ox || 0) * ts, my = (e.oy || 0) * ts; ents.push({ y: Y + my + ts * 0.86, draw: () => { drawGloom(c, e, X + mx + ts / 2 + sh, Y + my + ts * (e.boss || e.giant ? 0.96 : 0.88), ts * (e.boss ? 1.22 : e.giant ? 1.16 : 1), T); if (e.giant) drawZzz(c, X + ts * 0.7, Y + ts * 0.1, ts, T); } }); }
    if (q.seer && cell.crit && ((cell.t === 'ob' && !cell.cleared) || cell.enemy)) { const a = 0.55 + 0.45 * Math.sin(T * 4 + k); c.fillStyle = 'rgba(255,233,160,' + a + ')'; starPath(c, X + ts * 0.84, Y + ts * 0.16, ts * 0.13, ts * 0.05, 4, T); c.fill(); }
  }
  if (q.rolls) for (const o of q.rolls) { const [, ry] = qXY(o.k); ents.push({ y: q.oy + (ry + 0.88) * ts, draw: () => drawRoller(c, q, o, ts, T) }); }
  if (q.sel) { const u = (T - q.sel.t) / 0.7; if (u >= 1) q.sel = null; else { c.strokeStyle = 'rgba(255,233,160,' + (1 - u) + ')'; c.lineWidth = 2; rrect(c, q.ox + q.sel.x * ts + 2 - u * 3, q.oy + q.sel.y * ts + 2 - u * 3, ts - 4 + u * 6, ts - 4 + u * 6, ts * 0.2); c.stroke(); } }
  let j = 0; // followers trail behind
  for (const f of q.lits) {
    if (f.stationed) { f.x = w.plate.x; f.y = w.plate.y - 0.1; f.lift = 0; }
    else if (!f.busy) {
      const tk = q.trail[Math.min(q.trail.length - 1, j + 1)]; let [tx, ty] = qXY(tk); const same = tx === q.px && ty === q.py ? 1 : 0.4;
      tx += [-0.36, 0.36, 0][j % 3] * same; ty += [-0.13, -0.13, -0.34][j % 3] * same;
      const dx = tx - f.x, dy = ty - f.y; f.x += dx * Math.min(1, dt * 7); f.y += dy * Math.min(1, dt * 7);
      f.lift = Math.hypot(dx, dy) > 0.06 ? Math.abs(Math.sin(T * 13 + j)) * ts * 0.09 : 0; j++;
    }
    const fear = !f.busy && !f.stationed && afraidNear(w, f), sh = fear ? Math.sin(T * 40 + f.i) * ts * 0.02 : 0;
    const eyed = q.eye === f && bossNear(w, q.px, q.py);
    ents.push({ y: q.oy + (f.y + 0.84) * ts, draw: () => { const fx = q.ox + (f.x + 0.5) * ts + sh, fy = q.oy + (f.y + 0.84) * ts; drawCreature(c, f.L, fx, fy, ts * 0.46, T, { lift: f.lift, mood: f.busy ? 'happy' : fear || eyed ? 'sad' : 'idle', glow: 0.26 }); if (f.dizzy) drawDizzy(c, fx, fy - ts * 0.5 - f.lift, ts); if (eyed) drawEyed(c, fx, fy - ts * 0.62 - f.lift, ts); } });
  }
  if (q.lost) {   // the lost little, found, trots along at the back
    const f = q.lost, [tx, ty] = qXY(q.trail[Math.min(q.trail.length - 1, j + 1)]), dx = tx - f.x, dy = ty - f.y; f.x += dx * Math.min(1, dt * 6); f.y += dy * Math.min(1, dt * 6);
    const lift = Math.hypot(dx, dy) > 0.06 ? Math.abs(Math.sin(T * 13 + 7)) * ts * 0.09 : 0;
    ents.push({ y: q.oy + (f.y + 0.84) * ts, draw: () => drawCreature(c, f.L, q.ox + (f.x + 0.5) * ts, q.oy + (f.y + 0.84) * ts, ts * 0.4, T, { lift, mood: 'happy', glow: 0.3 }) });
  }
  q.petMoodT -= dt;
  ents.push({ y: q.oy + (q.fy + 0.86) * ts + 0.5, draw: () => drawCreature(c, q.look, q.ox + (q.fx + 0.5) * ts, q.oy + (q.fy + 0.86) * ts, ts * 0.7 * [0.82, 0.9, 1, 1.05][q.look.stage], T, { lift: q.petHop * ts, mood: q.petMoodT > 0 ? 'happy' : 'idle', glow: 0.36 }) });
  if (q.calmFx) for (const f of q.calmFx.slice()) {   // a calmed gloom steps aside, waves, and fades away (4.4.11)
    f.t += dt; if (f.t > 2.4) { q.calmFx.splice(q.calmFx.indexOf(f), 1); continue; }
    const u = f.t / 2.4, X = q.ox + (f.x + 0.5 + u * 0.35) * ts, Y = q.oy + (f.y + 0.9) * ts - u * ts * 0.4;
    ents.push({ y: Y, draw: () => { c.save(); c.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; drawCalm(c, { g: f.g }, X, Y, ts * (f.boss ? 1.15 : 0.95), T); c.restore(); } });
  }
  ents.sort((a, b) => a.y - b.y); for (const e of ents) e.draw();
  for (const [bx, by, id] of badges) drawBadge(c, bx, by, ts * 0.4, T, id);   // what a vault asks for, over everything that stands in front of it
  if (q.seen) { drawDark(c, q); if (q.seer) for (let k = 0; k < w.cells.length; k++) { const cell = w.cells[k]; if (cell.crit && ((cell.t === 'ob' && !cell.cleared) || cell.enemy)) { const x = k % w.W, y = (k - x) / w.W, a = 0.55 + 0.45 * Math.sin(T * 4 + k); c.fillStyle = 'rgba(255,233,160,' + a + ')'; starPath(c, q.ox + x * ts + ts * 0.84, q.oy + y * ts + ts * 0.16, ts * 0.13, ts * 0.05, 4, T); c.fill(); } } }
  if (q.wx) drawQuestWeather(c, q, dt);
  if (q.scroll) wildMap(c, q);
  for (const m of q.motes) glow(c, VW * (0.5 + 0.55 * Math.sin(T * m.sx + m.ax)), topIn + (VH - topIn - botIn) * (0.5 + 0.5 * Math.sin(T * m.sy + m.ay)), 7, B.accent[0], B.accent[1], B.accent[2], 0.35);
}

// dizzy: three small stars circling over its head; eyed by a boss: a pulsing pink mark over it
function drawDizzy(c, x, y, ts) { c.fillStyle = '#ffe58a'; for (let i = 0; i < 3; i++) { const a = T * 4 + i * TAU / 3; starPath(c, x + Math.cos(a) * ts * 0.2, y + Math.sin(a) * ts * 0.06, ts * 0.06, ts * 0.025, 5, a); c.fill(); } }
function drawEyed(c, x, y, ts) { const a = 0.6 + 0.4 * Math.sin(T * 6); c.fillStyle = 'rgba(255,120,170,' + a + ')'; c.beginPath(); c.moveTo(x, y + ts * 0.05); c.lineTo(x - ts * 0.08, y - ts * 0.08); c.lineTo(x + ts * 0.08, y - ts * 0.08); c.closePath(); c.fill(); }
// the boss is within four steps of the Glimmerkin
function bossNear(w, px, py) { for (let k = 0; k < w.cells.length; k++) { const e = w.cells[k].enemy; if (e && e.boss) { const x = k % w.W, y = (k - x) / w.W; return Math.abs(x - px) + Math.abs(y - py) <= 4; } } return false; }
// a little within two steps of a gloom that scares it looks worried and trembles
function afraidNear(w, f) {
  const fx = Math.round(f.x), fy = Math.round(f.y);
  for (let y = fy - 2; y <= fy + 2; y++) for (let x = fx - 2; x <= fx + 2; x++) { if (x < 0 || y < 0 || x >= w.W || y >= w.H || Math.abs(x - fx) + Math.abs(y - fy) > 2) continue; const e = w.cells[y * w.W + x].enemy; if (e && afraid(f, e)) return true; }
  return false;
}

/* ---------- HUD + bar ---------- */
function updateQuestHud() {
  const q = Q, w = q.world, left = Math.max(0, w.need - q.loot.shards);
  $('#q-name').textContent = w.name; $('#q-biome').textContent = (q.road ? 'Long road, world ' + q.road + ' · ' : q.region ? 'Journey · ' : q.rare ? 'Rare · ' : q.locked ? 'Locked world · ' : '') + q.B.name + ' · ' + sizeLabel(w);
  updateRuleChip(); $('#q-shards').textContent = q.errand ? '✦ ' + errandProgress(q) : '✦ ' + Math.min(q.loot.shards, w.need) + ' / ' + w.need + ' star shards';
  $('#q-hint').textContent = !q.acted && S.quests === 0 && q.loot.shards === 0 ? 'Tap a tile to walk. Tap anything in your way to send a little.' : left ? (q.errand ? errandLeft(q) : 'Find ' + left + ' more star shard' + (left > 1 ? 's' : '') + ' to wake the way out.') : 'The way out is awake. Step into the ring of light.';
  if (q.road && left) { const h = roadHint(q); if (h) $('#q-hint').textContent = h; }
  const bag = Object.keys(TOOLS).filter(k => S.tools[k] > 0).map(k => k + S.tools[k] + '.' + (q.kept[k] || 0)).join() + '|' + (q.basket || []).join(), kept = k => q.kept[k] ? (q.kept[k] >= S.tools[k] ? q.kept[k] + ' kept' : S.tools[k] + ', ' + q.kept[k] + ' kept') : S.tools[k];
  if (bag !== q.bag) { q.bag = bag; const el = $('#q-bag'); el.innerHTML = bag !== '|' ? Object.keys(TOOLS).filter(k => S.tools[k] > 0).map(k => '<span data-tool="' + k + '"' + (q.kept[k] ? ' class="held"' : '') + ' aria-label="' + TOOLS[k].name + ', ' + kept(k) + '"><canvas data-ic="thing:tool:' + k + '" data-size="22"></canvas>' + kept(k) + '</span>').join('') + basketBag(q) : '<span style="color:var(--mute)">No tools in the bag yet</span>'; paintIcons(el); markHints(q); }
}
function buildQuestBar() {
  ui.barQuest.innerHTML = Q.lits.map((f, i) => '<button class="chip" data-chip="' + i + '"><canvas data-ic="little:' + f.l.id + '" data-size="30"></canvas><span class="nm">' + esc(f.l.name) + '</span><span class="pp"></span></button>').join('') + '<div class="side"><button class="go" data-q="rally">Rally</button><button data-q="leave">Leave</button></div>';
  paintIcons(ui.barQuest); updateQuestBar();
}
function updateQuestBar() {
  if (!Q) return;
  ui.barQuest.querySelectorAll('.chip').forEach((b, i) => { const f = Q.lits[i]; b.querySelector('.pp').innerHTML = f.stationed ? 'on plate' : pips(f.sp, f.max); b.classList.toggle('away', f.stationed); b.setAttribute('aria-label', f.l.name + ', ' + f.sp + ' sparks'); });
  const r = ui.barQuest.querySelector('[data-q="rally"]'); if (r) r.style.opacity = Q.rally ? 1 : 0.35;
}
/* Tools that would help right now: a pool or chasm in reach for a bridge seed, a gloom in reach for the scare-bell,
   the sealed moon gate in reach for a moon key, and a little out of sparks for a spark lantern. Each glows in the bag,
   and the first time one ever glows a toast says how to use it. */
// tools not kept for a locked world's locks, free to spend on anything else
const spare = t => (S.tools[t] || 0) - (Q && Q.kept ? Q.kept[t] || 0 : 0);
const TOOL_HINT = {
  seed: 'Your bridge seed can cross the pool or chasm in reach. Tap it and plant the seed.',
  bell: 'Your scare-bell can send off a gloom in reach. Tap the gloom and ring the bell.',
  key: 'Your moon key opens the moon gate for good. Tap the gate and turn the key.',
  lantern: 'A little is out of sparks. Tap it in the bar below to light a spark lantern.'
};
function toolHints(q) {
  const w = q.world, out = new Map(), has = t => spare(t) > 0; if (!Object.keys(TOOLS).some(t => S.tools[t] > 0)) return out;
  const prev = flood(w, q.px, q.py, q), near = k => nearIn(w, prev, k % w.W, (k - k % w.W) / w.W) >= 0;
  // a lock in reach first: its tool was kept for it
  w.cells.forEach((c, k) => { if (c.lock && !out.has(c.lock) && S.tools[c.lock] > 0 && ((c.t === 'ob' && !c.cleared) || c.enemy) && near(k)) out.set(c.lock, 'Your ' + TOOLS[c.lock].name.toLowerCase() + ' is kept for the ' + (c.enemy ? 'giant gloom' : OBST[c.ob].name.toLowerCase()) + ' in reach. Tap it.'); });
  if (w.vault) { const v = w.cells[w.vault.y * w.W + w.vault.x].vault; if (!v.open && has(v.tool) && near(w.vault.y * w.W + w.vault.x)) out.set(v.tool, 'Your ' + TOOLS[v.tool].name.toLowerCase() + ' opens the treasure vault in reach. Tap the vault.'); }
  if (w.puzzle) { const P = w.cells[w.puzzle.y * w.W + w.puzzle.x].puzzle, t = P.step < 2 && PUZZLES[P.id].steps[P.step]; if (t && t !== 'fly' && !out.has(t) && has(t) && near(w.puzzle.y * w.W + w.puzzle.x)) out.set(t, 'Your ' + TOOLS[t].name.toLowerCase() + ' could help with the ' + PUZZLES[P.id].name.toLowerCase() + ' in reach. Tap it.'); }
  if (has('lantern') && !out.has('lantern') && q.lits.some(f => f.sp < 1 && !f.stationed)) out.set('lantern', TOOL_HINT.lantern);
  if (has('key') && !out.has('key') && w.gate && !q.gateOpen && near(w.gate.y * w.W + w.gate.x)) out.set('key', TOOL_HINT.key);
  for (let k = 0; k < w.cells.length; k++) {
    const c = w.cells[k];
    if (has('seed') && !out.has('seed') && c.t === 'ob' && !c.cleared && (c.ob === 'chasm' || c.ob === 'water') && near(k)) out.set('seed', TOOL_HINT.seed);
    if (has('bell') && !out.has('bell') && c.enemy && !c.enemy.boss && near(k)) out.set('bell', TOOL_HINT.bell);
  }
  return out;
}
function markHints(q) { $('#q-bag').querySelectorAll('[data-tool]').forEach(sp => sp.classList.toggle('hint', !!q.hints && q.hints.has(sp.dataset.tool))); }
function refreshHints(q) {
  if (q.world.locks && q.world.locks.some(t => !S.j.lockTold[t]) && lockCard(q)) return;
  const h = toolHints(q), key = [...h.keys()].sort().join(); if (key === q.hintKey) return;
  q.hintKey = key; q.hints = h; markHints(q);
  const told = S.j.toolTold; for (const t of Object.keys(TOOLS)) if (h.has(t) && !told[t]) { told[t] = true; toast(h.get(t), 4600); save(); break; }
}
/* The first time each kind of lock comes into reach, a card says what it is and which tool opens it, once for good. */
function lockCard(q) {
  const w = q.world; if (!w.locks || !ui.sheet.hidden || q.busy) return false;
  const told = S.j.lockTold, prev = flood(w, q.px, q.py, q);
  const k = w.cells.findIndex((c, k) => c.lock && !told[c.lock] && ((c.t === 'ob' && !c.cleared) || c.enemy) && nearIn(w, prev, k % w.W, (k - k % w.W) / w.W) >= 0); if (k < 0) return false;
  const c = w.cells[k], t = c.lock, L = LOCK_SAY[t]; told[t] = true; S.j.toolTold[t] = true; save();
  openSheet('<h2>Something new: a ' + L.name + '</h2><div class="card"><canvas data-ic="' + (c.enemy ? 'gloom:' + c.enemy.g + ':3' : 'ob:' + c.ob) + '" data-size="56"></canvas><div class="tx"><strong>' + esc(L.name[0].toUpperCase() + L.name.slice(1)) + '</strong><small>' + esc(L.how) + '</small></div></div><h3>What opens it</h3><div class="card" style="border-color:var(--mint)"><canvas data-ic="thing:tool:' + t + '" data-size="48"></canvas><span class="tx"><strong>' + esc(TOOLS[t].name) + '</strong><small>' + esc(TOOLS[t].text) + ' You brought one, kept for this lock.</small></span></div><p class="dim" style="margin-top:10px">Tap the ' + esc(L.name) + ', then use the tool. The trader sells more.</p><div class="btns"><button class="btn main" data-do="ok">Got it</button></div>', { ok: closeSheet });
  return true;
}
// a tool in the bag says what it does when tapped, and what it would help with now if it glows
$('#q-bag').addEventListener('click', e => {
  const bb = e.target.closest('[data-berry]'); if (bb && Q && scene === 'quest') { toast(BERRY[bb.dataset.berry] + ' from the picnic basket. Tap a little in the bar below to give it: 2 sparks for its own kind, 1 for any other.', 4200); return; }
  const sp = e.target.closest('[data-tool]'); if (!sp || !Q || scene !== 'quest') return; const t = sp.dataset.tool;
  toast(TOOLS[t].name + ': ' + TOOLS[t].text + (Q.hints && Q.hints.has(t) ? ' ' + Q.hints.get(t) : ''), 4200);
});
function openChip(f) {
  const q = Q, n = S.tools.lantern || 0, can = n > 0 && f.sp < f.max && !q.busy;
  openSheet('<div class="card"><canvas data-ic="little:' + f.l.id + '" data-size="64"></canvas><div class="tx"><strong>' + esc(f.l.name) + '</strong><small>' + esc(kindLabel(f.l)) + ' · ' + f.sp + ' of ' + f.max + ' sparks' + (f.stationed ? ' · holding the moon plate' : '') + '</small><small>' + esc(skillLine(f.l)) + '</small></div></div><div class="list" style="margin-top:10px">' + basketRows(f) + (n > 0 ? '<button class="card' + (can ? '' : ' off') + '" data-do="lantern"' + (can ? '' : ' disabled') + '><canvas data-ic="thing:tool:lantern" data-size="44"></canvas><span class="tx"><strong>Use a spark lantern</strong><small>' + (f.sp >= f.max ? 'Already full of sparks' : 'Refill ' + esc(f.l.name) + ' to ' + f.max + ' sparks') + '</small></span><span class="tag">' + n + ' left</span></button>' : '') + (f.stationed ? '<button class="card" data-do="back"><canvas data-ic="plate" data-size="44"></canvas><span class="tx"><strong>Call ' + esc(f.l.name) + ' back</strong><small>The moon gate closes again</small></span></button>' : '') + '</div><div class="btns"><button class="btn" data-do="x">Close</button></div>', {
    x: closeSheet, back: () => { closeSheet(); if (Q === q) recall(f); }, feed: d => { closeSheet(); if (Q === q) basketFeed(f, d.el); },
    lantern: () => { closeSheet(); if (Q !== q || !(S.tools.lantern > 0) || f.sp >= f.max) return; S.tools.lantern--; f.sp = f.max; const [mx, my] = [q.ox + (f.x + 0.5) * q.ts, q.oy + (f.y + 0.4) * q.ts]; burst(mx, my, 26, 46, { kind: 'star', v: 140, size: 5 }); floatText(mx, my - 10, 'Full of sparks'); sfx('grow'); updateQuestBar(); updateQuestHud(); }
  });
}
ui.barQuest.addEventListener('click', e => {
  if (!Q || Q.done) return; unlockAudio();
  const chip = e.target.closest('[data-chip]'), b = e.target.closest('[data-q]');
  if (chip) { openChip(Q.lits[+chip.dataset.chip]); return; }
  if (!b || Q.busy) return;
  if (b.dataset.q === 'rally' && !Q.rally) { toast(Q.rallyWhy); sfx('no'); }
  else if (b.dataset.q === 'rally') {
    Q.rally = false; Q.rallyWhy = 'Already rallied on this quest.'; for (const f of Q.lits) f.sp = Math.min(f.max, f.sp + 1); Q.petMoodT = 1.2; anim(0.4, u => { if (Q) Q.petHop = Math.sin(u * Math.PI) * 0.3; });
    const [mx, my] = cellMid(Q.px, Q.py); burst(mx, my, 16, 340, { kind: 'heart', v: 110, size: 5, life: 0.9 }); sfx('grow'); toast(S.pet.name + ' rallies the littles. One spark each.'); updateQuestBar();
  } else if (b.dataset.q === 'leave' && Q.road) roadLeave();
  else if (b.dataset.q === 'leave') openSheet('<h2>Head home?</h2><p>You keep everything you found, but only half the stardust. This world will have drifted away by the time you look again.</p><div class="btns"><button class="btn" data-do="stay">Stay</button><button class="btn main" data-do="go">Head home</button></div>', { stay: closeSheet, go: () => { closeSheet(); finishQuest(false); } });
});

/* ---------- walking + collecting ---------- */
function collectAt(k, fetched) {
  const q = Q, c = q.world.cells[k], it = c.item;
  if (c.drop && q.carry && !fetched) deliver(k);
  if (!it) return;
  c.item = null; const [x, y] = qXY(k), [mx, my] = cellMid(x, y); q.petMoodT = 0.6;
  if (it.look) errandFind(it, k, x, y, mx, my);
  else if (it.k === 'shard') { if (it.bonus) { q.loot.dust += 8; floatText(mx, my, '+8 stardust', '#b9f3ff'); } else { q.loot.shards++; floatText(mx, my, q.loot.shards >= q.world.need ? 'The way out wakes' : 'Star shard'); } burst(mx, my, 14, it.bonus ? 190 : 46, { kind: 'star', v: 120, size: 5 }); sfx('shard'); }
  else if (it.k === 'lost') lostFound(q, it, mx, my);
  else if (it.k === 'plank') plankFound(q, mx, my);
  else if (it.k === 'berry') { const n = (it.n || 1) * (q.dbl ? 2 : 1) * (q.clover ? 2 : 1); q.loot.berries[it.el] = (q.loot.berries[it.el] || 0) + n; floatText(mx, my, '+' + n + ' ' + BERRY[it.el], hsl(EL_HUE[it.el], 90, 76)); burst(mx, my, 6, EL_HUE[it.el], { v: 70 }); sfx('pick'); }
  else if (it.k === 'dew') { const n = q.dew2 ? 2 : 1; for (const f of q.lits) f.sp = Math.min(f.max, f.sp + n); floatText(mx, my, '+' + n + ' spark' + (n > 1 ? 's' : '') + ' each', '#9fefff'); burst(mx, my, 12, 190, { v: 100 }); sfx('skill'); updateQuestBar(); }
  else if (it.k === 'egg') { q.loot.eggs.push({ hue: it.hue, twin: !!it.twin }); floatText(mx, my, it.twin ? 'A twin egg!' : 'An egg!', '#ffc2dc'); burst(mx, my, it.twin ? 30 : 16, it.hue, { kind: 'star', v: 120, size: 5 }); sfx('shard'); }
  else if (it.k === 'chest') { const d = it.dust * (q.clover ? 2 : 1); q.loot.dust += d; floatText(mx, my, '+' + d + ' stardust' + (q.clover ? ' (clover)' : '')); if (it.tool) { const nm = giveThing('tool:' + it.tool); q.found.push('tool:' + it.tool); floatText(mx, my - 20, nm, '#c9f7d0'); } burst(mx, my, 18, 46, { kind: 'star', v: 140, size: 5 }); sfx('shard'); }
  else if (it.k === 'gift') { const nm = giveThing(it.id); q.found.push(it.id); floatText(mx, my, nm, '#ffd2f0'); for (let i = 0; i < 3; i++) burst(mx, my, 10, i * 120 + 40, { kind: 'star', v: 150, size: 6, life: 1 }); sfx('win'); toast('Found: ' + nm + '. ' + thingText(it.id), 4200); }
  updateQuestHud();
}
/* A journey errand's thing, picked up by the Glimmerkin or fetched by a little. Each counts as a star shard would. */
function errandFind(it, k, x, y, mx, my) {
  const q = Q, e = q.errand || { id: it.look, el: it.el || 'bloom', thing: it.thing || 0, place: 0 }; q.loot.shards++;
  const wake = q.loot.shards >= q.world.need ? ' The way out wakes.' : '';
  if (it.look === 'lost') {
    q.lost = { L: lookFor(it.el, it.seed || 1), x, y }; floatText(mx, my - 10, 'Found you!', '#ffc2dc'); burst(mx, my, 16, 340, { kind: 'heart', v: 110, size: 5, life: 0.9 }); sfx('chirp');
    toast('The lost ' + KINDS[it.el].species + ' is so glad to see you. It follows you now.' + wake, 3600);
  } else if (it.look === 'gather') {
    q.loot.berries[it.el] = (q.loot.berries[it.el] || 0) + 1; floatText(mx, my, BERRY[it.el] + ' ' + Math.min(q.loot.shards, q.world.need) + ' of ' + q.world.need, hsl(EL_HUE[it.el], 90, 76)); burst(mx, my, 12, EL_HUE[it.el], { kind: 'star', v: 110, size: 4 }); sfx('pick');
    if (wake) toast('That is all the ' + errandPlural(it.el) + '.' + wake);
  } else if (it.look === 'bloom') {
    q.world.cells[k].woke = it.el; floatText(mx, my - 10, 'It wakes!', hsl(FLOWERS[it.el].hue, 90, 80)); burst(mx, my, 18, FLOWERS[it.el].hue, { kind: 'star', v: 120, size: 5 }); sfx('grow');
    if (wake) toast('Every ' + FLOWERS[it.el].name + ' here is awake.' + wake);
  } else {
    q.carry = true; const T0 = CARRY_THINGS[e.thing] || CARRY_THINGS[0]; floatText(mx, my - 10, 'Found ' + T0.name, '#ffe6a0'); burst(mx, my, 14, 46, { kind: 'star', v: 120, size: 5 }); sfx('shard');
    toast('You have ' + T0.name + '. Carry it to ' + CARRY_PLACES[e.place] + ', the glowing stone.', 3600);
    const w = q.world; if (w.drop && q.px === w.drop.x && q.py === w.drop.y) deliver(qKey(w.drop.x, w.drop.y));
  }
}
function deliver(k) {
  const q = Q, e = q.errand; if (!q.carry) return; q.carry = false; q.loot.shards++; const [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  burst(mx, my, 30, 46, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); floatText(mx, my - 12, 'Home!', '#ffe6a0');
  toast((e ? errandDone(e) : 'It is home.') + (q.loot.shards >= q.world.need ? ' The way out wakes.' : ''), 3600);
}
function walkTo(k) { if (Q.walking) { Q.nextWalk = k; Q.walkTok++; return; } doWalk(k); }
async function doWalk(k) {
  const q = Q, w = q.world, tok = ++q.walkTok, prev = (q.rule && ruleFlood(q, k)) || flood(w, q.px, q.py, q); if (!prev.has(k)) return;
  q.walking = true;
  for (const step of pathFrom(prev, k).slice(1)) {
    if (Q !== q || tok !== q.walkTok || q.done) break;
    const [x, y] = qXY(step), x0 = q.fx, y0 = q.fy;
    if (q.rolls) { await rollWait(q, step); if (Q !== q || tok !== q.walkTok) break; }
    if (!passable(w, x, y, q)) { if (q.tide) toast('The tide is in. Wait for it to turn.'); else if (q.wand) wanderToast(q, step); sfx('no'); break; }
    q.goingTo = step;
    if (Math.abs(x - x0) + Math.abs(y - y0) > 1.5) await ruleCarry(q, x0, y0, x, y);       // a gust, or a slide
    else await anim(0.14, u => { q.fx = lerp(x0, x, u); q.fy = lerp(y0, y, u); q.petHop = Math.sin(u * Math.PI) * 0.1; });
    if (Q !== q) return;
    q.px = x; q.py = y; q.fx = x; q.fy = y; q.petHop = 0; q.goingTo = -1; q.trail.unshift(step); if (q.trail.length > 6) q.trail.length = 6; sfx('step'); collectAt(step); if (q.bogSeen) bogLook(q); if (q.rule) ruleStep(q, step); if (q.world.trial) trialStep(q, step); if (q.world.rest) restStep(q, step);
    if (w.gate && x === w.gate.x && y === w.gate.y && !q.gateLatched) latchGate('The gate knows you now and stays open.');
    if (x === w.exit.x && y === w.exit.y && tok === q.walkTok) { q.quickWay = false; arriveExit(); break; }
    if (w.quick && tok === q.walkTok && quickStep(q, step)) break;
  }
  q.walking = false; if (Q === q && q.nextWalk === null && tok === q.walkTok && secretHere(q)) openSecret();
  if (Q === q && q.nextWalk !== null && !q.done && !q.busy) { const n = q.nextWalk; q.nextWalk = null; doWalk(n); } else q.nextWalk = null;
}
function latchGate(msg) {
  const q = Q, w = q.world; q.gateLatched = true; q.gateOpen = true; const f = q.lits.find(z => z.stationed), [gx, gy] = cellMid(w.gate.x, w.gate.y);
  burst(gx, gy, 18, 160, { kind: 'star', v: 120, size: 5 });
  if (f) { f.stationed = false; f.x = q.px; f.y = q.py; msg += ' ' + f.l.name + ' hops back.'; }
  toast(msg, 3600); updateQuestBar();
}
async function arriveExit() {
  const q = Q, w = q.world, left = w.need - q.loot.shards;
  if (left > 0) { toast('The way out is asleep. ' + (q.errand ? errandLeft(q) : left + ' more star shard' + (left > 1 ? 's' : '') + '.')); sfx('no'); return; }
  q.done = true; sfx('win'); const [mx, my] = cellMid(q.px, q.py); burst(mx, my, 40, 46, { kind: 'star', v: 220, size: 7, life: 1.1 }); burst(mx, my, 20, 280, { v: 160 });
  // Bright finish: sparks still unspent shower up as stardust
  const spare = q.lits.reduce((n, f) => n + f.sp, 0);
  if (spare && q.road) floatText(mx, my - 26, 'Sparks carry on: ' + spare, '#ffe6a0');
  else if (spare) { for (const f of q.lits) if (f.sp) burst(q.ox + (f.x + 0.5) * q.ts, q.oy + (f.y + 0.4) * q.ts, 6 * f.sp, f.L.hue, { kind: 'star', v: 150, size: 5, g: -120, life: 1.2 }); floatText(mx, my - 26, 'Bright finish +' + spare * BRIGHT * (farWay(q) ? 2 : 1) + ' stardust', '#ffe6a0'); }
  await anim(0.9, u => { q.petHop = Math.sin(u * Math.PI * 3) * 0.2; }); if (Q === q) finishQuest(true);
}

/* ---------- sending littles ---------- */
async function littleTravel(f, keys, sp) { for (const k of keys) { const [x, y] = qXY(k), x0 = f.x, y0 = f.y; if (Math.abs(x - x0) + Math.abs(y - y0) > 1.5) { await littleFly(f, x, y); continue; } await anim(sp || 0.08, u => { f.x = lerp(x0, x, u); f.y = lerp(y0, y, u); f.lift = Math.sin(u * Math.PI) * Q.ts * 0.1; }); } }
async function littleFly(f, x, y) { const x0 = f.x, y0 = f.y, d = Math.hypot(x - x0, y - y0); await anim(0.15 + d * 0.07, u => { const e = ease(u); f.x = lerp(x0, x, e); f.y = lerp(y0, y, e); f.lift = Math.sin(u * Math.PI) * Q.ts * 0.5; }); }
function beginAct(f) { Q.busy = true; Q.walkTok++; Q.nextWalk = null; Q.acted = true; f.busy = true; }
function endAct(f) { f.busy = false; f.lift = 0; if (Q) { Q.busy = false; updateQuestBar(); updateQuestHud(); } }
async function lunge(f, nk, x, y, n) { const [nx, ny] = qXY(nk); for (let i = 0; i < n; i++) await anim(0.22, u => { const s = Math.sin(u * Math.PI); f.x = nx + (x - nx) * 0.5 * s; f.y = ny + (y - ny) * 0.5 * s; }); }
function clearFx(c, x, y, label) { const [mx, my] = cellMid(x, y); burst(mx, my, 26, FX_HUE[c.ob], { kind: c.ob === 'shadow' || c.ob === 'water' ? 'star' : 'dot', v: 150, size: 5 }); sfx('skill'); c.cleared = true; floatText(mx, my - 8, label, hsl(FX_HUE[c.ob], 90, 78)); }
async function sendClear(f, k) {
  const q = Q, w = q.world, [x, y] = qXY(k), c = w.cells[k], prev = flood(w, q.px, q.py, q), near = nearIn(w, prev, x, y); if (near < 0) return;
  beginAct(f); const path = pathFrom(prev, near); await littleTravel(f, path); await lunge(f, near, x, y, 1); if (Q !== q) return;
  clearFx(c, x, y, KINDS[OBST[c.ob].by].verb + '!'); f.sp--; f.acts++; updateQuestBar(); if (q.rule === 'emberfall' && c.ob === 'bramble') spreadFire(q, k);
  await wait(0.2); await littleTravel(f, path.slice().reverse()); endAct(f);
}
async function sendPair(fs, k) {
  const q = Q, w = q.world, [x, y] = qXY(k), c = w.cells[k], prev = flood(w, q.px, q.py, q), near = nearIn(w, prev, x, y); if (near < 0) return;
  const O = OBST[c.ob], path = pathFrom(prev, near); fs.forEach(f => beginAct(f));
  await Promise.all(fs.map((f, i) => (async () => { await wait(i * 0.12); await littleTravel(f, path); })()));
  await Promise.all(fs.map(f => lunge(f, near, x, y, 1))); if (Q !== q) return;
  clearFx(c, x, y, O.skill + '!'); const cost = fs.length > 1 ? 1 : 2; fs.forEach(f => { f.sp -= cost; f.acts += 2; });
  S.j.pairs = S.j.pairs || {}; S.j.pairs[c.ob] = (S.j.pairs[c.ob] || 0) + 1; updateQuestBar();
  await wait(0.2); await Promise.all(fs.map(f => littleTravel(f, path.slice().reverse()))); fs.forEach(f => { f.busy = false; f.lift = 0; }); endAct(fs[0]);
}
function gloomGone(c, x, y, dust, label, calm) {
  const q = Q, [mx, my] = cellMid(x, y), e = c.enemy, hue = GLOOMS[e.g].hue; S.j.glooms[e.boss ? 'boss' : e.g] = (S.j.glooms[e.boss ? 'boss' : e.g] || 0) + 1;
  if (calm) { recordCalm(e, q.B); (q.calmFx = q.calmFx || []).push({ x, y, g: e.g, boss: !!e.boss, t: 0 }); burst(mx, my - 10, 6, 340, { kind: 'heart', v: 50, size: 6, life: 1.6, g: 0 }); }
  c.enemy = null; c.shake = false; q.loot.dust += dust; burst(mx, my, e.boss ? 70 : 30, hue, { v: e.boss ? 240 : 170, size: 6, g: -40, life: 0.9 }); if (e.boss) burst(mx, my, 40, 46, { kind: 'star', v: 220, size: 7, life: 1.2 });
  floatText(mx, my - 8, label + ' +' + dust + ' stardust'); sfx(e.boss ? 'win' : 'skill');
}
async function sendFight(f, k) {
  const q = Q, w = q.world, [x, y] = qXY(k), c = w.cells[k], prev = flood(w, q.px, q.py, q), near = nearIn(w, prev, x, y); if (near < 0) return;
  const e = c.enemy; if (!e || afraid(f, e) || (e.boss && f.dizzy)) return;
  const cost = e.boss ? 1 : fightCost(e, f.kinds, f.ring), [mx, my] = cellMid(x, y);
  beginAct(f); const path = pathFrom(prev, near); await littleTravel(f, path);
  for (let i = 0; i < (e.boss ? 2 : 3); i++) { await lunge(f, near, x, y, 1); if (Q !== q) return; c.shake = true; sfx('hit'); burst(mx, my - 6, 8, f.L.hue, { v: 110, size: 4 }); setTimeout(() => { c.shake = false; }, 160); }
  f.sp -= cost; f.acts += 2;
  if (e.boss) { const hit = f.kinds.includes(GLOOMS[e.g].weak) || f.ring ? 2 : 1; e.tough -= hit; for (const z of q.lits) z.dizzy = false; if (e.tough <= 0) { q.eye = null; gloomGone(c, x, y, 15, storyCalm() ? 'The boss is calmed!' : 'The boss bursts!', storyCalm()); } else { floatText(mx, my - 8, hit > 1 ? 'A mighty hit!' : 'It staggers', '#ffb0c4'); sfx('roar'); await bossSwipe(q, c, f); if (Q !== q) return; } }
  else gloomGone(c, x, y, 3, storyCalm() ? 'Calmed!' : 'Poof!', storyCalm());
  updateQuestBar(); await wait(0.2); await littleTravel(f, path.slice().reverse()); endAct(f);
}
async function sendFetch(f, k, fly) {
  const q = Q, w = q.world, [x, y] = qXY(k);
  beginAct(f);
  if (fly) { await littleFly(f, x, y); if (Q !== q) return; collectAt(k, true); f.sp--; f.acts++; updateQuestBar(); await wait(0.12); await littleFly(f, q.px, q.py); }
  else { const prev = flood(w, q.px, q.py, q); if (!prev.has(k)) { endAct(f); return; } const path = pathFrom(prev, k); await littleTravel(f, path, 0.065); if (Q !== q) return; collectAt(k, true); await wait(0.08); await littleTravel(f, path.slice().reverse(), 0.065); }
  endAct(f);
}
async function sendStation(f) {
  const q = Q, w = q.world, pk = qKey(w.plate.x, w.plate.y), prev = flood(w, q.px, q.py, q); if (!prev.has(pk)) return;
  beginAct(f); await littleTravel(f, pathFrom(prev, pk)); if (Q !== q) return;
  f.stationed = true; q.gateOpen = true; sfx('gate'); const [gx, gy] = cellMid(w.gate.x, w.gate.y); burst(gx, gy, 24, 160, { kind: 'star', v: 130, size: 5 });
  toast('The moon gate stays open while ' + f.l.name + ' holds the plate.', 3600); endAct(f);
}
function recall(f) {
  const q = Q, w = q.world; if (q.busy || !f.stationed) return;
  const [px, py] = cellMid(w.plate.x, w.plate.y); burst(px, py, 12, f.L.hue, { v: 90 }); f.stationed = false; q.gateOpen = q.gateLatched; f.x = q.px; f.y = q.py; q.walkTok++; q.nextWalk = null;
  const [mx, my] = cellMid(q.px, q.py); burst(mx, my, 12, f.L.hue, { v: 90 }); sfx('pick'); toast(f.l.name + ' pops back to your side. The gate closes.'); updateQuestBar();
}
/* Boss swipes back. A boss always eyes one little. After any strike it survives, it swipes at that little, who goes dizzy and sits out the next strike; a little that strikes while eyed dodges.
   It never swipes when that would leave nobody able to strike, so a boss can always be beaten. */
function bossEye(q, not) { const ok = q.lits.filter(z => !z.stationed && z !== not); const pool = ok.length ? ok : q.lits; return pool[Math.floor(Math.random() * pool.length)]; }
function canStrike(z, e) { return !z.stationed && !z.dizzy && !afraid(z, e) && z.sp >= 1; }
// a little will not go near a gloom that scares its kind, unless it wears an ember ring
function afraid(f, e) { return scared(e, f.l.kind) && !f.ring; }
async function bossSwipe(q, c, f) {
  const e = c.enemy, t = q.eye;
  if (t && t !== f && !t.stationed && q.lits.some(z => z !== t && canStrike(z, e))) {
    await wait(0.25); if (Q !== q) return; c.shake = true; setTimeout(() => { c.shake = false; }, 220); sfx('hit');
    t.dizzy = true; const tx = q.ox + (t.x + 0.5) * q.ts, ty = q.oy + (t.y + 0.3) * q.ts; burst(tx, ty, 10, 50, { kind: 'star', v: 80, size: 4 }); floatText(tx, ty - 10, t.l.name + ' is dizzy', '#ffd0e0');
  } else if (t === f) { const [fx, fy] = [q.ox + (f.x + 0.5) * q.ts, q.oy + (f.y + 0.3) * q.ts]; floatText(fx, fy - 26, f.l.name + ' dodges!', '#c8ffd8'); }
  q.eye = bossEye(q, t);
}
/* single-use tools */
function useTool(tool, k) {
  const q = Q, w = q.world, [x, y] = qXY(k), c = w.cells[k], [mx, my] = cellMid(x, y), lock = c.lock === tool; if (!(lock ? S.tools[tool] > 0 : spare(tool) > 0) || q.busy) return;
  S.tools[tool]--; if (lock && q.kept[tool]) q.kept[tool]--; q.acted = true; q.walkTok++; q.nextWalk = null;
  if (tool === 'seed') { clearFx(c, x, y, 'It grows!'); burst(mx, my, 20, 120, { v: 120, size: 5 }); }
  else if (tool === 'bell') { sfx('tinkle'); c.shake = true; setTimeout(() => { if (Q === q && c.enemy) gloomGone(c, x, y, 1, c.enemy.giant ? 'It wakes and flees!' : 'It flees!'); updateQuestHud(); }, 450); }
  else if (tool === 'key' && lock) { sfx('gate'); clearFx(c, x, y, 'The lock turns!'); }
  else if (tool === 'key') { sfx('gate'); latchGate('The moon key turns. The gate stays open.'); }
  updateQuestHud();
}

/* ---------- tapping the world ---------- */
function questTap(pt) {
  const q = Q; if (!q || q.busy || q.done) return;
  const w = q.world, x = Math.floor((pt.x - q.ox) / q.ts), y = Math.floor((pt.y - q.oy) / q.ts); if (x < 0 || y < 0 || x >= w.W || y >= w.H) return;
  const k = qKey(x, y), c = w.cells[k], prev = flood(w, q.px, q.py, q); q.sel = { x, y, t: T };
  if (w.plate && w.plate.x === x && w.plate.y === y) return openPlate(prev);
  if (c.trial) return openTrial(k, prev);
  if (c.vault) return openVault(k, prev);
  if (c.puzzle) return openPuzzle(k, prev);
  if (c.relic) return openRelic(k, prev);
  if ((c.bog || c.t === 'bridge') && crossTap(q, k, c, prev)) return;
  if (q.rule && ruleTap(q, k, c, prev)) return;
  if (c.enemy) return openTarget(k, 'enemy', prev);
  if (c.t === 'ob' && !c.cleared) return openTarget(k, 'ob', prev);
  if (c.t === 'gate' && !q.gateOpen) { const n = Math.max(0, spare('key')); return openSheet('<h2>Moon gate</h2><div class="card"><canvas data-ic="gate" data-size="56"></canvas><div class="tx"><strong>Sealed</strong><small>Somewhere in this world lies a moon plate. The gate opens only while a little sits on it.</small></div></div>' + (n ? '<div class="list" style="margin-top:10px">' + toolRow('key', 'Turn a moon key', 'Opens the gate for good') + '</div>' : '') + '<div class="btns"><button class="btn' + (n ? '' : ' main') + '" data-do="ok">I will look for the plate</button></div>', { ok: closeSheet, tool: () => { closeSheet(); if (Q === q) useTool('key', k); } }); }
  if (c.t === 'islet') { if (c.item) openTarget(k, 'fetch', prev); return; }
  if (prev.has(k)) {
    if (c.item && c.item.k !== 'lost' && !(x === q.px && y === q.py)) { const free = q.lits.filter(f => !f.stationed && !f.busy); if (free.length) return sendFetch(free[q.fetchN++ % free.length], k, false); }
    return walkTo(k);
  }
  if (c.item && c.item.k !== 'lost') return openTarget(k, 'fetch', prev);
  if (c.t !== 'wall') { toast('No way through yet.'); sfx('no'); }
}
// a little's portrait with the sparks it has left shown underneath, for the send sheet
function portrait(f, size) { return '<span class="pt"><canvas data-ic="little:' + f.l.id + '" data-size="' + size + '"></canvas><span class="sp">' + pips(f.sp, f.max) + '<b>' + f.sp + '</b></span></span>'; }
function rowHtml(f, i, label, cost, why) {
  return '<button class="card' + (why ? ' off' : '') + '" data-do="send" data-i="' + i + '"' + (why ? ' disabled' : '') + '>' + portrait(f, 48) + '<span class="tx"><strong>' + esc(f.l.name) + '</strong><small>' + esc(why || label) + '</small></span>' + (why ? '' : '<span class="tag cost">' + (cost ? cost + (cost > 1 ? ' sparks' : ' spark') : 'Free') + '</span>') + '</button>';
}
/* ---------- treasure vaults ---------- */
const VAULT_FROM = 3;   // vaults begin after this many finished quests
const VAULT_LOCK = {
  key: { lock: 'A moon lock holds the door shut. A moon key turns it.', use: 'Turn a moon key', no: 'Only a moon key opens a moon lock', done: 'The moon key turns, and the door swings wide.' },
  seed: { lock: 'Thorny roots have grown over the door. The vine of a bridge seed would pull them aside.', use: 'Plant a bridge seed', no: 'The roots are too tough for a little', done: 'The vine pulls the roots aside, and the door swings wide.' },
  bell: { lock: 'A gloom sleeps against the door and will not wake for anyone. A scare-bell would send it off.', use: 'Ring the scare-bell', no: 'It will not wake for a little', done: 'The gloom wakes with a start and flees, and the door swings wide.' },
  lantern: { lock: 'It is pitch dark behind the door. A spark lantern would light the way in.', use: 'Light a spark lantern', no: 'Too dark for a little to go in', done: 'The lantern lights the way in, and the vault glitters.' }
};
// what a vault holds: stardust and two different rare things, rolled from the world's seed
function vaultLoot(w) {
  const r = RNG((w.seed ^ 0x10075) >>> 0), pool = ['charm:' + r.pick(Object.keys(CHARMS)), 'star']; if (S.maps < 3) pool.push('map'); if (S.chimes < 8) pool.push('chime');
  return { dust: r.int(25, 35), things: r.shuffle(pool).slice(0, 2) };
}
function openVault(k, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), v = w.cells[k].vault, L = VAULT_LOCK[v.tool], n = Math.max(0, spare(v.tool)), reach = nearIn(w, prev, x, y) >= 0;
  if (v.open) { toast('The vault is empty now.'); return; }
  const why = !reach ? 'No way to it yet. Clear a way first.' : !n ? (S.tools[v.tool] > 0 ? 'Your ' + TOOLS[v.tool].name.toLowerCase() + ' is kept for a lock on the way.' : 'You have no ' + TOOLS[v.tool].name.toLowerCase() + '. The trader sells them.') : '';
  openSheet('<div class="card"><canvas data-ic="vault" data-size="56"></canvas><div class="tx"><strong>Treasure vault</strong><small>' + esc(L.lock) + '</small></div></div><p class="dim" style="margin-top:10px">It is off the way. You can finish this world without it.</p><h3>Use a tool</h3><div class="list">' + (why ? '<div class="card off"><canvas data-ic="thing:tool:' + v.tool + '" data-size="48"></canvas><span class="tx"><strong>' + esc(L.use) + '</strong><small>' + esc(why) + '</small></span></div>' : toolRow(v.tool, L.use, 'Opens it for good. Better than any chest inside.')) + '</div><h3>Send a little</h3><div class="list">' + q.lits.map(f => '<div class="card off">' + portrait(f, 40) + '<span class="tx"><strong>' + esc(f.l.name) + '</strong><small>' + esc(L.no) + '</small></span></div>').join('') + '</div><div class="btns"><button class="btn" data-do="x">Not now</button></div>', { x: closeSheet, tool: () => { closeSheet(); if (Q === q && !why) crackVault(k); } });
}
function crackVault(k) {
  const q = Q, w = q.world, c = w.cells[k], v = c.vault; if (!v || v.open || !(spare(v.tool) > 0) || q.busy) return;
  S.tools[v.tool]--; v.open = true; q.acted = true; S.j.vaults = (S.j.vaults || 0) + 1;
  const [x, y] = qXY(k), [mx, my] = cellMid(x, y), L = vaultLoot(w); q.loot.dust += L.dust; for (const id of L.things) { giveThing(id); q.found.push(id); }
  for (let i = 0; i < 3; i++) burst(mx, my, 12, i * 120 + 40, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); updateQuestHud();
  openSheet('<h2>The vault opens</h2><div class="card"><canvas data-ic="vault:open" data-size="56"></canvas><div class="tx"><strong>Treasure vault</strong><small>' + esc(VAULT_LOCK[v.tool].done) + '</small></div></div><h3>Inside</h3><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + L.dust + ' stardust</span>' + L.things.map(id => '<span><canvas data-ic="thing:' + id + '" data-size="30"></canvas>' + esc(thingName(id)) + '</span>').join('') + '</div><p class="dim" style="margin-top:10px">It goes home with you at the end of the quest, like everything else you find.</p><div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet });
}
/* ---------- two-step puzzles ---------- */
const PUZZLE_FROM = 5;   // puzzles begin after this many finished quests
const PUZZLE_SAY = {
  chest: { text: 'A chest lies at the bottom of a rocky pool, and a gloom sleeps on top of it. Only a scare-bell will shift it, and only a flier can dive that deep.',
    steps: { bell: { use: 'Ring the scare-bell', hint: 'Sends a sleeping gloom running.', ok: 'The gloom wakes and flees. The chest glints under the water.', wrong: '' }, fly: { use: 'Dive for the chest', hint: 'A flier dives to the bottom of the pool.', wrong: 'The gloom is sitting on the chest. Nobody can get near it yet.' } },
    done: 'Up comes the chest, dripping.' },
  cave: { text: 'A cave mouth, pitch dark inside. Something glints at the back. A spark lantern would light the way in.',
    steps: { lantern: { use: 'Light a spark lantern', hint: 'Lights up the dark.', ok: 'The cave lights up. A chasm runs across the floor, with a chest beyond it.', wrong: '' }, seed: { use: 'Plant a bridge seed', hint: 'A vine bridge grows over a gap.', wrong: 'Too dark to see where to plant it. Light the cave first.' } },
    done: 'A vine bridge grows across the chasm, and the chest is yours.' }
};
// which puzzles the player could open now: the tools to spare (beyond those a locked world keeps) and a flier for a dive
function puzzlesFor(portal, flier) {
  const n = t => (S.tools[t] || 0) - (portal.locked && portal.needs.includes(t) ? 1 : 0);
  return PUZZLE_IDS.filter(id => PUZZLES[id].steps.every(s => s === 'fly' ? flier : n(s) > 0));
}
const puzzleBadge = P => { const s = PUZZLES[P.id].steps[P.step]; return s === 'fly' ? 'charm:feather' : 'tool:' + s; };
function puzzleLoot(w) { const r = RNG((w.seed ^ 0x2a771e) >>> 0), pool = ['charm:' + r.pick(Object.keys(CHARMS)), 'star']; if (S.maps < 3) pool.push('map'); if (S.chimes < 8) pool.push('chime'); return { dust: r.int(30, 45), things: r.shuffle(pool).slice(0, 2) }; }
function openPuzzle(k, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), P = w.cells[k].puzzle, D = PUZZLES[P.id], L = PUZZLE_SAY[P.id], reach = nearIn(w, prev, x, y) >= 0;
  if (P.step >= 2) { toast('Nothing left inside.'); return; }
  const stepHtml = (s, i) => {
    const say = L.steps[s], head = '';
    if (P.step > i) return '<div class="card off"><canvas data-ic="' + (s === 'fly' ? 'thing:charm:feather' : 'thing:tool:' + s) + '" data-size="44"></canvas><span class="tx">' + head + '<strong>' + esc(say.use) + '</strong><small>Done</small></span><span class="tag yes">✓</span></div>';
    if (s === 'fly') { const fl = q.lits.map((f, j) => [f, j]).filter(([f]) => f.fly); return fl.length ? fl.map(([f, j]) => rowHtml(f, j, say.use + '. ' + say.hint, 1, f.stationed ? 'Holding the moon plate' : !reach ? 'No way to it yet. Clear a way first' : f.sp < 1 ? 'Out of sparks' : '')).join('') : '<div class="card off"><canvas data-ic="thing:charm:feather" data-size="44"></canvas><span class="tx">' + head + '<strong>' + esc(say.use) + '</strong><small>Only a flier can dive that deep: a Gale little, or one wearing a feather.</small></span></div>'; }
    const n = Math.max(0, spare(s)), why = !reach ? 'No way to it yet. Clear a way first.' : !n ? 'You have no ' + TOOLS[s].name.toLowerCase() + ' to spare. The trader sells them.' : '';
    return '<button class="card' + (why ? ' off' : '') + '" data-do="step" data-s="' + s + '"' + (why ? ' disabled' : '') + '><canvas data-ic="thing:tool:' + s + '" data-size="44"></canvas><span class="tx">' + head + '<strong>' + esc(say.use) + '</strong><small>' + esc(why || say.hint) + '</small></span>' + (why ? '' : '<span class="tag yes">' + n + ' left</span>') + '</button>';
  };
  openSheet('<div class="card"><canvas data-ic="puzzle:' + P.id + ':' + P.step + '" data-size="56"></canvas><div class="tx"><strong>' + esc(D.name) + '</strong><small>' + esc(P.step ? L.steps[D.steps[0]].ok : L.text) + '</small></div></div><p class="dim" style="margin-top:10px">It is off the way. Two things open it, one after the other: work out which comes first.</p><h3>Open it</h3><div class="list">' + D.steps.map((s, i) => [s, i]).sort((a, b) => ((w.seed >> a[1]) & 1) - ((w.seed >> b[1]) & 1)).map(([s, i]) => stepHtml(s, i)).join('') + '</div><div class="btns"><button class="btn" data-do="x">Not now</button></div>', {
    x: closeSheet, step: d => { closeSheet(); if (Q === q) puzzleStep(k, d.s); }, send: d => { const f = q.lits[+d.i]; closeSheet(); if (Q === q && !q.busy) puzzleStep(k, 'fly', f); }
  });
}
function puzzleStep(k, s, f) {
  const q = Q, w = q.world, c = w.cells[k], P = c.puzzle, D = PUZZLES[P.id]; if (!P || P.step >= 2 || q.busy) return;
  if (D.steps[P.step] !== s) { toast(PUZZLE_SAY[P.id].steps[s].wrong, 3600); sfx('no'); return; }
  const [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  if (s === 'fly') return puzzleDive(f, k);
  if (!(spare(s) > 0)) return;
  S.tools[s]--; q.acted = true; P.step++; burst(mx, my, 16, s === 'lantern' ? 46 : 120, { kind: 'star', v: 120, size: 5 }); sfx(s === 'bell' ? 'tinkle' : 'grow'); updateQuestHud();
  if (P.step >= 2) crackPuzzle(k); else toast(PUZZLE_SAY[P.id].steps[s].ok, 3600);
}
async function puzzleDive(f, k) {
  const q = Q, [x, y] = qXY(k); if (!f || !f.fly || f.sp < 1 || f.stationed) return;
  beginAct(f); await littleFly(f, x, y); if (Q !== q) return; f.sp--; f.acts++; updateQuestBar(); crackPuzzle(k); await wait(0.12); await littleFly(f, q.px, q.py); endAct(f);
}
function crackPuzzle(k) {
  const q = Q, w = q.world, P = w.cells[k].puzzle; P.step = 2; q.acted = true; S.j.puzzles = (S.j.puzzles || 0) + 1;
  const [x, y] = qXY(k), [mx, my] = cellMid(x, y), L = puzzleLoot(w); q.loot.dust += L.dust; for (const id of L.things) { giveThing(id); q.found.push(id); }
  for (let i = 0; i < 3; i++) burst(mx, my, 12, i * 120 + 40, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); updateQuestHud();
  openSheet('<h2>Worked it out</h2><div class="card"><canvas data-ic="puzzle:' + P.id + ':2" data-size="56"></canvas><div class="tx"><strong>' + esc(PUZZLES[P.id].name) + '</strong><small>' + esc(PUZZLE_SAY[P.id].done) + '</small></div></div><h3>Inside</h3><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + L.dust + ' stardust</span>' + L.things.map(id => '<span><canvas data-ic="thing:' + id + '" data-size="30"></canvas>' + esc(thingName(id)) + '</span>').join('') + '</div><p class="dim" style="margin-top:10px">It goes home with you at the end of the quest, like everything else you find.</p><div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet });
}
/* ---------- keepsake places: the chime door and the starfruit shrine ---------- */
const RELIC_FROM = 6;   // keepsake places begin after this many finished quests
// the places the player can use: a chime door needs three chime stones to play on, a shrine a starfruit to offer
function relicsFor() { return RELIC_IDS.filter(id => id === 'song' ? S.chimes >= 3 : (S.pantry.star || 0) > 0); }
// the chime door's tune: three notes (four with six stones or more) from the stones the player has, set by the world's seed
function songTune(w) { const r = RNG((w.seed ^ 0x50c6) >>> 0), n = S.chimes >= 6 ? 4 : 3, out = []; while (out.length < n) { const i = r.int(0, Math.max(0, S.chimes - 1)); if (i !== out[out.length - 1]) out.push(i); } return out; }
function relicLoot(w) { const r = RNG((w.seed ^ 0x5011f) >>> 0), pool = ['charm:' + r.pick(Object.keys(CHARMS)), 'tool:' + r.pick(Object.keys(TOOLS))]; if (S.maps < 3) pool.push('map'); return { dust: r.int(25, 35), things: [r.pick(pool)] }; }
function playTune(tune) { tune.forEach((i, j) => setTimeout(() => sfx('note', CHIME_NOTES[i]), j * 520)); }
function openRelic(k, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), R = w.cells[k].relic, reach = nearIn(w, prev, x, y) >= 0;
  if (R.done) { toast(R.id === 'song' ? 'The chime door stands open. Nothing left inside.' : 'The starfruit glows in the shrine\'s bowl.'); return; }
  if (R.id === 'song') {
    const tune = songTune(w), got = q.songIn || (q.songIn = []);
    const dots = tune.map((_, i) => '<span style="display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;background:' + (i < got.length ? 'var(--lantern)' : 'rgba(255,255,255,.18)') + '"></span>').join('');
    openSheet('<div class="card"><canvas data-ic="relic:song" data-size="56"></canvas><div class="tx"><strong>Chime door</strong><small>A stone door with notes carved in it. It hums a tune of ' + tune.length + ' notes. Play it back on your chime stones and it opens.</small></div></div><p class="dim" style="margin-top:10px">It is off the way. Nothing is spent.</p>' + (reach ? '<div class="btns"><button class="btn" data-do="listen">Listen to the tune</button></div><h3>Your chime stones</h3><p style="margin:4px 0 8px">' + dots + '</p><div class="party">' + Array.from({ length: S.chimes }, (_, i) => '<button class="pick" data-do="note" data-n="' + i + '"><canvas data-ic="thing:chime" data-size="36"></canvas>' + (i + 1) + '</button>').join('') + '</div>' : '<p class="dim">No way to it yet. Clear a way first.</p>') + '<div class="btns"><button class="btn" data-do="x">Not now</button></div>', {
      x: closeSheet, listen: () => { q.songIn = []; playTune(tune); openRelic(k, prev); },
      note: d => { const n = +d.n; sfx('note', CHIME_NOTES[n]); got.push(n); if (got[got.length - 1] !== tune[got.length - 1]) { q.songIn = []; toast('Not quite. Listen again, then play it back.', 3000); openRelic(k, prev); return; } if (got.length >= tune.length) { closeSheet(); q.songIn = []; openSongDoor(k); return; } openRelic(k, prev); }
    });
    return;
  }
  const n = S.pantry.star || 0, why = !reach ? 'No way to it yet. Clear a way first.' : !n ? 'You have no starfruit left. They turn up in worlds and at the trader.' : '';
  openSheet('<div class="card"><canvas data-ic="relic:shrine" data-size="56"></canvas><div class="tx"><strong>Starfruit shrine</strong><small>A little shrine with an empty stone bowl. Long ago, travellers left a starfruit here for luck.</small></div></div><p class="dim" style="margin-top:10px">It is off the way.</p><div class="list"><button class="card' + (why ? ' off' : '') + '" data-do="offer"' + (why ? ' disabled' : '') + ' style="border-color:var(--mint)"><canvas data-ic="thing:star" data-size="48"></canvas><span class="tx"><strong>Offer a starfruit</strong><small>' + esc(why || 'Every little fills with sparks, and one more besides.') + '</small></span>' + (why ? '' : '<span class="tag yes">' + n + ' left</span>') + '</button></div><div class="btns"><button class="btn" data-do="x">Not now</button></div>', {
    x: closeSheet, offer: () => { closeSheet(); if (Q === q && !why) offerStar(k); }
  });
}
function openSongDoor(k) {
  const q = Q, w = q.world, R = w.cells[k].relic; if (R.done) return; R.done = true; q.acted = true; S.j.songs = (S.j.songs || 0) + 1;
  const [x, y] = qXY(k), [mx, my] = cellMid(x, y), L = relicLoot(w); q.loot.dust += L.dust; for (const id of L.things) { giveThing(id); q.found.push(id); }
  for (let i = 0; i < 3; i++) burst(mx, my, 12, i * 120 + 40, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); updateQuestHud();
  openSheet('<h2>The chime door opens</h2><div class="card"><canvas data-ic="relic:song:done" data-size="56"></canvas><div class="tx"><strong>Chime door</strong><small>The last note rings, and the door swings open.</small></div></div><h3>Inside</h3><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + L.dust + ' stardust</span>' + L.things.map(id => '<span><canvas data-ic="thing:' + id + '" data-size="30"></canvas>' + esc(thingName(id)) + '</span>').join('') + '</div><div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet });
}
function offerStar(k) {
  const q = Q, w = q.world, R = w.cells[k].relic; if (R.done || !(S.pantry.star > 0) || q.busy) return;
  S.pantry.star--; R.done = true; q.acted = true; S.j.shrines = (S.j.shrines || 0) + 1;
  for (const f of q.lits) { f.max += 1; f.sp = f.max; }
  const [x, y] = qXY(k), [mx, my] = cellMid(x, y); for (let i = 0; i < 3; i++) burst(mx, my, 14, 50, { kind: 'star', v: 150, size: 6, life: 1 }); sfx('grow'); updateQuestBar(); updateQuestHud();
  toast('The starfruit glows in the bowl. Every little fills with sparks, and one more besides.', 4200);
}
function toolRow(tool, label, text) { return '<button class="card" data-do="tool" style="border-color:var(--mint)"><canvas data-ic="thing:tool:' + tool + '" data-size="48"></canvas><span class="tx"><strong>' + label + '</strong><small>' + text + '</small></span><span class="tag yes">' + S.tools[tool] + ' left</span></button>'; }
function openTarget(k, type, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), c = w.cells[k], reach = nearIn(w, prev, x, y) >= 0;
  let title, text, icon, note = '', rows = '', run, tool = null, extra = '';
  if (type === 'ob' && c.lock) {
    // a lock: no little can open it, only the tool kept for it
    const O = OBST[c.ob]; title = O.name; text = O.text; icon = 'ob:' + c.ob; run = () => { };
    rows = q.lits.map((f, i) => rowHtml(f, i, '', 0, c.ob === 'wide' ? 'Too wide to cross' : 'Only a moon key opens it')).join('');
    if (S.tools[c.lock] > 0 && reach) { tool = c.lock; extra = toolRow(c.lock, c.lock === 'seed' ? 'Plant your bridge seed' : 'Turn your moon key', 'Kept for this world. ' + (c.lock === 'seed' ? 'It grows across in a blink.' : 'The gates swing open.')); }
    else note = !reach ? 'No way to it yet. Clear a way first.' : 'You have no ' + TOOLS[c.lock].name.toLowerCase() + ' left. Head home and come back with one.';
  } else if (type === 'enemy' && c.enemy.giant) {
    const e = c.enemy, G = GLOOMS[e.g]; title = 'Giant ' + G.name; text = 'Fast asleep across the way, and far too big to chase off. A scare-bell would wake it and send it running.'; icon = 'gloom:' + e.g + ':3'; run = () => { };
    rows = q.lits.map((f, i) => rowHtml(f, i, '', 0, 'Too big to chase off')).join('');
    if (S.tools.bell > 0 && reach) { tool = 'bell'; extra = toolRow('bell', 'Ring your scare-bell', 'Kept for this world. It wakes and runs.'); }
    else note = !reach ? 'No way to it yet. Clear a way first.' : 'You have no scare-bell left. Head home and come back with one.';
  } else if (type === 'ob' && OBST[c.ob].pair) {
    // two littles together: one of each kind, or a twin with both
    const O = OBST[c.ob], [A, B] = O.pair; title = O.name; text = O.text; icon = 'ob:' + c.ob; run = fs => sendPair(fs, k);
    const free = f => !f.stationed, list = [];
    q.lits.forEach((f, i) => { if (f.kinds.includes(A) && f.kinds.includes(B)) list.push({ fs: [f], is: [i], cost: 2 }); });
    q.lits.forEach((f, i) => q.lits.forEach((g, j) => { if (i < j && ((f.kinds.includes(A) && g.kinds.includes(B)) || (f.kinds.includes(B) && g.kinds.includes(A)))) list.push({ fs: [f, g], is: [i, j], cost: 1 }); }));
    rows = list.map(o => { const why = o.fs.some(f => !free(f)) ? 'One of them is holding the moon plate' : !reach ? 'Too far. Clear a way to it first' : o.fs.some(f => f.sp < o.cost) ? 'Not enough sparks' : '';
      return '<button class="card' + (why ? ' off' : '') + '" data-do="send" data-i="' + o.is.join(',') + '"' + (why ? ' disabled' : '') + '><span style="display:flex;gap:6px">' + o.fs.map(f => portrait(f, o.fs.length > 1 ? 36 : 48)).join('') + '</span><span class="tx"><strong>' + o.fs.map(f => esc(f.l.name)).join(' and ') + '</strong><small>' + esc(why || O.skill + (o.fs.length > 1 ? ', together' : ', with both skills')) + '</small></span>' + (why ? '' : '<span class="tag cost">' + o.cost + (o.cost > 1 ? ' sparks' : ' spark each') + '</span>') + '</button>'; }).join('');
    if (!list.length) note = 'This needs two littles working together: a ' + KINDS[A].label + ' little and a ' + KINDS[B].label + ' little, or a twin with both kinds.';
  } else if (type === 'ob') {
    const O = OBST[c.ob], K = KINDS[O.by]; title = O.name; text = O.text; icon = 'ob:' + c.ob; run = f => sendClear(f, k);
    rows = q.lits.map((f, i) => rowHtml(f, i, K.does, 1, f.stationed ? 'Holding the moon plate' : !f.kinds.includes(O.by) ? 'Not a ' + K.label + ' little' : !reach ? 'Too far. Clear a way to it first' : f.sp < 1 ? 'Out of sparks' : '')).join('');
    if (!q.lits.some(f => f.kinds.includes(O.by))) note = 'Nobody in this party can shift it. That takes a ' + K.label + ' little, a ' + K.species + '.';
    if ((c.ob === 'chasm' || c.ob === 'water') && reach && spare('seed') > 0) { tool = 'seed'; extra = toolRow('seed', 'Plant a bridge seed', 'Grows across in a blink. No sparks needed'); }
  } else if (type === 'enemy') {
    const e = c.enemy, G = GLOOMS[e.g]; title = e.boss ? 'Boss ' + G.name : G.name; icon = 'gloom:' + e.g + ':' + e.tough + (e.boss ? ':boss' : ''); run = f => sendFight(f, k);
    const eyed = e.boss && q.eye ? q.eye : null;
    text = (e.boss ? 'Huge, cross, and sitting on the way out. Each strike costs a spark and knocks off a heart. ' + KINDS[G.weak].label + ' littles and ember rings knock off two.' + (eyed ? ' It is eyeing ' + eyed.l.name + ': after the next strike it swipes, and ' + eyed.l.name + ' goes dizzy and sits out one strike. If ' + eyed.l.name + ' strikes, it dodges.' : '') : 'It blocks the way and will not budge. Weak to ' + KINDS[G.weak].label + '.') + ' ' + KINDS[G.scares].label + ' littles are too scared to go near it.';
    rows = q.lits.map((f, i) => { const cost = e.boss ? 1 : fightCost(e, f.kinds, f.ring), strong = f.kinds.includes(G.weak); return rowHtml(f, i, e.boss ? (strong || f.ring ? 'Strike hard: two hearts' : 'Strike: one heart') + (f === eyed ? ', and dodge its swipe' : '') : (storyCalm() ? 'Calm it' : 'Chase it off') + (strong ? ' (it fears ' + KINDS[G.weak].label + ')' : ''), cost, f.stationed ? 'Holding the moon plate' : afraid(f, e) ? 'Too scared to go near it' : e.boss && f.dizzy ? 'Dizzy. It sits out this strike' : !reach ? 'Too far. Clear a way to it first' : f.sp < cost ? 'Needs ' + cost + (cost > 1 ? ' sparks' : ' spark') : ''); }).join('');
    if (!e.boss && reach && spare('bell') > 0) { tool = 'bell'; extra = toolRow('bell', 'Ring the scare-bell', 'It runs. No sparks needed'); }
    if (e.boss && spare('bell') > 0) note = 'The scare-bell does nothing to a boss.';
  } else {
    const it = c.item; title = ITEM_NAME(it); text = c.t === 'islet' ? 'It sits on an islet no path reaches.' : 'No path leads there yet.'; icon = ITEM_ICON(it); run = f => sendFetch(f, k, true);
    rows = q.lits.map((f, i) => rowHtml(f, i, 'Fly over and fetch it', 1, f.stationed ? 'Holding the moon plate' : !f.fly ? 'Cannot fly' : f.sp < 1 ? 'Out of sparks' : '')).join('');
    if (!q.lits.some(f => f.fly)) note = c.t === 'islet' ? 'Only a flier can reach it: a Gale little, or one wearing a feather.' : 'Clear a path, or bring a flier: a Gale little, or one wearing a feather.';
  }
  openSheet('<div class="card"><canvas data-ic="' + icon + '" data-size="56"></canvas><div class="tx"><strong>' + esc(title) + '</strong><small>' + esc(text) + '</small></div></div>' + (note ? '<p class="dim" style="margin-top:10px">' + esc(note) + '</p>' : '') + (extra ? '<h3>Use a tool</h3><div class="list">' + extra + '</div>' : '') + '<h3>' + (type === 'ob' && OBST[c.ob].pair ? 'Send them together' : 'Send a little') + '</h3><div class="list">' + rows + '</div>', { send: d => { const fs = String(d.i).split(',').map(i => q.lits[+i]); closeSheet(); if (Q === q && !q.busy) run(type === 'ob' && OBST[c.ob].pair ? fs : fs[0]); }, tool: () => { closeSheet(); if (Q === q && tool) useTool(tool, k); } });
}
function openPlate(prev) {
  const q = Q, w = q.world, held = q.lits.find(f => f.stationed), ok = prev.has(qKey(w.plate.x, w.plate.y));
  if (q.gateLatched) { if (ok) walkTo(qKey(w.plate.x, w.plate.y)); toast('The moon gate already knows you.'); return; }
  const head = '<div class="card"><canvas data-ic="plate" data-size="56"></canvas><div class="tx"><strong>Moon plate</strong><small>The moon gate opens only while a little sits here.</small></div></div>';
  if (held) return openSheet(head + '<div class="btns"><button class="btn" data-do="x">Leave ' + esc(held.l.name) + ' there</button><button class="btn main" data-do="back">Call ' + esc(held.l.name) + ' back</button></div>', { x: closeSheet, back: () => { closeSheet(); recall(held); } });
  openSheet(head + '<h3>Send a little</h3><div class="list">' + q.lits.map((f, i) => rowHtml(f, i, 'Sit on the plate', 0, ok ? '' : 'Cannot reach the plate yet')).join('') + '</div>', { send: d => { const f = q.lits[+d.i]; closeSheet(); if (Q === q && !q.busy) sendStation(f); } });
}

/* ---------- going home ---------- */
function finishQuest(success) {
  if (Q.road) { roadFinish(success); return; }   // a world of the long road leads to a camp, not home (4.4.33)
  const q = Q, p = S.pet, lines = []; let dust = q.loot.dust + q.loot.shards * 3 + (success ? (q.rare ? 30 : 15) : 0); if (!success) dust = Math.floor(dust / 2);
  if (q.potDust) dust += q.potDust;
  if (success && q.lostKid) { dust += LOST_DUST; S.j.lostHome = (S.j.lostHome || 0) + 1; lines.push('The lost ' + KINDS[q.lostKid].species + ' found its way home: ' + LOST_DUST + ' stardust.'); }
  if (success) { const pq = pathQuest(q); dust += pq.dust; lines.push(...pq.lines); }
  if (success && q.errand) { dust += ERRAND_DUST; lines.push('Errand done: ' + errandDone(q.errand) + ' ' + ERRAND_DUST + ' stardust for it.'); }
  const bright = success ? q.lits.reduce((n, f) => n + f.sp, 0) : 0, bx = success && farWay(q) ? 2 : 1; if (bright) { dust += bright * BRIGHT * bx; lines.push('Bright finish: ' + bright + (bright > 1 ? ' sparks' : ' spark') + ' left over, worth ' + bright * BRIGHT * bx + ' stardust' + (bx > 1 ? ', doubled for taking the far way.' : '.')); }
  for (const k in q.loot.berries) S.pantry[k] = (S.pantry[k] || 0) + q.loot.berries[k];
  const packed = basketHome(q); if (packed) lines.push((packed > 1 ? packed + ' berries' : 'One berry') + ' from the picnic basket came home to the pantry.');
  if (success && q.full) { S.pantry[q.B.el] = (S.pantry[q.B.el] || 0) + 1; lines.push('Full belly: ' + p.name + ' found one more ' + BERRY[q.B.el] + ' on the way home.'); }   // Belly of 60 or more when the party set out
  const perk = success && formPerk(q); if (perk) { if (perk.el) S.pantry[perk.el] = (S.pantry[perk.el] || 0) + perk.n; dust += perk.dust; lines.push(perk.line); }   // what the worn form gives (4.2.7)
  let eggs = 0, twins = 0, down = 0; for (const e of q.loot.eggs) { const went = keepEgg(Object.assign({ hue: e.hue, seed: (Math.random() * 2147483646) | 0, warm: 0, twin: e.twin }, e.kinds ? { kinds: e.kinds } : {})); if (went) { eggs++; if (went === 'burrow') down++; if (e.twin) { twins++; S.j.things['egg:twin'] = true; } } else { dust += 12; lines.push(fullLine() + ', so ' + (e.twin ? 'the twin egg' : 'the egg') + ' turned into 12 stardust.'); } }
  if (down) lines.push('The nest is full, so ' + (down > 1 ? down + ' eggs went' : 'the egg went') + ' to the burrow in the garden.');
  for (const f of q.lits) { const b = littleLevel(f.l.xp || 0), m0 = maxSparks(f.l); f.l.xp = (f.l.xp || 0) + (success ? 3 : 1) + f.acts; credit(f.l, 'q', (success ? 3 : 1) + f.acts); const a = littleLevel(f.l.xp); if (a > b) lines.push(f.l.name + ' reached level ' + a + (maxSparks(f.l) > m0 ? ' and now carries one more spark.' : '.') + grownLine(f.l, b, a)); }
  if (success) { S.quests++; formQuest(q); p.joy = clamp(p.joy + 12, 0, 100); } p.belly = clamp(p.belly - 10, 0, 100);
  lines.push(...potAfter(q, success), ...journeyAfter(q, success), ...muckAfter(q), ...dreamAfter(q), ...welcomeAfter(q)); const td = todayAfter(q, success); lines.push(...td.lines); dust += td.dust; rollPortals(true); const name = q.world.name; Q = null; scene = 'home'; closeSheet(); setSceneUI(); rebuildHome();
  if (pendingRemote) { adopt(pendingRemote); return; }
  if (success) { const ids = q.lits.map(f => f.l.id); for (const m of [wishEvent('visit', q.B.id), wishEvent('take', ids), littleWishEvent('visit', ids, q.B.id)]) if (m) lines.push(m); lines.push(...friendsAfter(ids), ...keepAfter(q), ...personaAfter(ids, q.B.id)); if (lines.length) layoutHome(); }
  S.dust += dust; const up = gainXp(dust); if (up) lines.unshift(up); if (success && S.quests === 1) lines.push('A trader\'s balloon has drifted in. Tap it to spend stardust.');
  save(); updateHud();
  const berries = Object.entries(q.loot.berries).map(([k, n]) => '<span><canvas data-ic="berry:' + k + '" data-size="26"></canvas>' + n + '</span>').join('');
  const found = q.found.map(id => '<span><canvas data-ic="thing:' + id + '" data-size="30"></canvas>' + esc(thingName(id)) + '</span>').join('');
  openSheet('<h2>' + (success ? 'Through the portal' : 'Home again') + '</h2><p>' + (success ? esc(name) + ' folds shut behind you. ' : 'You slip back the way you came. ') + esc(p.name) + ' is ' + (success ? 'delighted.' : 'glad to be home.') + '</p><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + dust + ' stardust</span>' + berries + (eggs ? '<span><canvas data-ic="' + (twins ? 'thing:egg:twin' : 'egg:' + q.loot.eggs[0].hue) + '" data-size="26"></canvas>' + eggs + (eggs > 1 ? ' eggs' : twins ? ' twin egg' : ' egg') + '</span>' : '') + '</div>' + (found ? '<h3>Found</h3><div class="loot" style="font-size:14px">' + found + '</div>' : '') + (lines.length ? '<ul class="plain" style="margin-top:10px">' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '') + (eggs ? '<p class="dim">Rub the egg in the nest to warm it until it hatches.</p>' : '') + '<div class="btns"><button class="btn main" data-do="ok">Back to the nest</button></div>', { ok: closeSheet }, () => { const due = takeUnlocks(); if (due.length) setTimeout(() => openUnlocks(due, () => setTimeout(tellStory, 250)), 250); else setTimeout(tellStory, 250); });
}
