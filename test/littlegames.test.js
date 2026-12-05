// Checks the little games' rules (4.3.3): every bed, board or pool a little game builds from a seed is fair, and a
// player who simply looks for a good move can reach the goal most of the time.
const C = require('../src/core.js');
let fail = 0; const bad = (...a) => { fail++; if (fail < 12) console.log('FAIL', ...a); };

/* ---------- Berry Swap ---------- */
// A fresh bed has no line already made and at least one swap. After every swap is played out the bed is still like
// that (it shuffles when no swap is left). A player who looks for a swap that lines up its own berry fills the basket
// in most games, and every game pays between 5 and 15 stardust.
{
  const n = C.SWAP.n, T = 1500; let full = 0, stars = 0, shuffles = 0, min = 99, max = 0;
  for (let t = 0; t < T; t++) {
    const r = C.RNG(5000 + t), g = C.swapFill(r, n), own = t % 6, pr = C.RNG(9000 + t); let basket = 0;
    if (g.length !== n * n || g.some(v => v < 0 || v > 5)) bad('swap: a bed with something odd in it', t);
    if (C.swapRuns(g, n).length) bad('swap: a fresh bed with a line already made', t);
    if (!C.swapMoves(g, n).length) bad('swap: a fresh bed with no swap', t);
    if (C.swapPlay(g.slice(), n, C.RNG(1), 0, 2 * n)) bad('swap: two berries that are not side by side swapped');
    for (let s = 0; s < C.SWAP.swaps && basket < C.SWAP.goal; s++) {
      const ms = C.swapMoves(g, n); if (!ms.length) { bad('swap: stuck with no swap', t); break; }
      const mine = ms.filter(([a, b]) => { const h = g.slice(); [h[a], h[b]] = [h[b], h[a]]; return C.swapRuns(h, n).some(run => h[run[0]] === own) || h[a] === C.SWAP.star || h[b] === C.SWAP.star; });
      const [a, b] = mine.length ? pr.pick(mine) : pr.pick(ms), res = C.swapPlay(g, n, r, a, b);
      if (!res || !res.steps.length) { bad('swap: a swap that did nothing', t); break; }
      basket += res.counts[own] || 0; if (res.shuffled) shuffles++; stars += res.steps.reduce((m, st) => m + st.made.length, 0);
      if (C.swapRuns(g, n).length) bad('swap: a bed left with a line made', t);
      if (!C.swapMoves(g, n).length) bad('swap: a bed left with no swap', t);
      if (g.some(v => v < 0 || v > 6)) bad('swap: a bed with something odd in it after a swap', t);
    }
    if (basket >= C.SWAP.goal) full++;
    const pay = C.gamePay(basket, C.SWAP.goal); min = Math.min(min, pay); max = Math.max(max, pay);
  }
  if (full < T * 0.65 || full > T * 0.97) bad('swap: the basket filled in', full, 'of', T, 'games, not most of them');
  if (stars < T) bad('swap: hardly any starfruit', stars);
  if (min < 5 || max > 15) bad('swap: pay outside 5 to 15', min, max);
  console.log('berry swap', { games: T, basketFull: full, starfruit: stars, shuffles, pay: [min, max] });
}

/* ---------- Pebble Pile ---------- */
// Pieces come in a fair bag (never more than eight bends or four lines in a row), every turn and drop
// keeps a piece inside the burrow, and a pile too high to take the next piece is always stamped down to make room.
// A player who places each piece with some thought sings the goal's rows in 36 pieces (about what 90 seconds holds)
// in nearly every game; a player who drops pieces anywhere is stamped down, and the game never sticks.
{
  let T = 1500; const C0 = C; let reach = 0, stamps = 0, glows = 0, pieces = 0, rows = 0;
  const holes = w => { let h = 0, top = []; for (let x = 0; x < C.PILE.cols; x++) { let t = C.PILE.rows; for (let y = 0; y < C.PILE.rows; y++) if (w[y * C.PILE.cols + x]) { t = y; break; } top.push(t); for (let y = t + 1; y < C.PILE.rows; y++) if (!w[y * C.PILE.cols + x]) h++; } let bump = 0; for (let x = 1; x < top.length; x++) bump += Math.abs(top[x] - top[x - 1]); return -h * 4 - bump * 0.6 - (C.PILE.rows - Math.min(...top)) * 0.5; };
  for (let t = 0; t < T; t++) {
    for (const careful of [true, false]) {
      const next = C.pileBag(7000 + t), w = C.pileWell(), pr = C.RNG(t); let s = 0, run = 0, last = '';
      for (let k = 0; k < 36; k++) {
        const p = next(); pieces++; if (p.glow >= 0) glows++; run = p.k === last ? run + 1 : 1; last = p.k; if (run > (p.k === 'bend' ? 8 : 4)) bad('pile: too many of one kind in a row', t);
        let sp = C.pileSpawn(w, p); if (!sp) { stamps++; C.pileStamp(w); sp = C.pileSpawn(w, p); if (!sp) { bad('pile: no room even after a stamp', t); break; } }
        let best = null, bv = -1e9; const opts = [];
        for (let rot = 0; rot < C.PILE_SHAPES[sp.k].length; rot++) for (let x = -2; x < C.PILE.cols; x++) { const q = Object.assign({}, sp, { rot, x }); if (!C.pileFits(w, q)) continue; const d = C.pileDrop(w, q); opts.push(d); if (careful) { const w2 = w.slice(), r2 = C.pileLand(w2, d), v = r2.count * 10 + holes(w2); if (v > bv) { bv = v; best = d; } } }
        if (!opts.length) { bad('pile: a piece with nowhere to go', t); break; }
        const turned = C.pileTurn(w, sp); if (turned && !C.pileFits(w, turned)) bad('pile: a turn into something', t);
        const res = C.pileLand(w, careful ? best : pr.pick(opts)); s += res.count; rows += res.rows.length;
        if (w.length !== C.PILE.cols * C.PILE.rows) bad('pile: the burrow changed size', t);
      }
      if (careful && s >= C.PILE.goal) reach++;
    }
  }
  if (reach < T * 0.9) bad('pile: the goal sung in only', reach, 'of', T, 'careful games');
  if (glows < pieces * 0.1 || glows > pieces * 0.2) bad('pile: glowing pebbles in', glows, 'of', pieces, 'pieces');
  if (!stamps) bad('pile: a careless player was never stamped down');
  console.log('pebble pile', { games: T, goalReached: reach, rowsSung: rows, stamps, glows, pieces, pay: [C.gamePay(0, C.PILE.goal), C.gamePay(99, C.PILE.goal)] });
}

/* ---------- Bubble Pop ---------- */
// Every pool is kept only when popping the biggest group each time pops the goal, so the goal can always be reached.
// After every pop the bubbles sit packed at the top of their columns and the columns packed to the left. A player who
// taps any group at all reaches the goal in most games, and every game ends.
{
  const T = 1500, P = C.POP, n = P.cols * P.rows; let reach = 0, pearls = 0, clears = 0, tries = 0;
  for (let t = 0; t < T; t++) {
    const p = C.genPop(3000 + t); if (!p) { bad('pop: no pool', t); continue; } tries += p.tries;
    if (p.g.length !== n || p.g.some(v => v < 1 || v > P.hues)) bad('pop: a pool with something odd in it', t);
    if (p.best < P.goal) bad('pop: a pool whose goal cannot be reached', t);
    const g = p.g.slice(), pr = C.RNG(t); let s = 0, taps = 0;
    for (let gs = C.popGroups(g); gs.length; gs = C.popGroups(g)) {
      const grp = pr.pick(gs); if (grp.length < 2 || grp.some(k => g[k] !== g[grp[0]])) bad('pop: a group that is not one', t);
      if (grp.length >= P.pearl) pearls++; s += grp.length; C.popApply(g, grp); taps++;
      for (let x = 0; x < P.cols; x++) { let gap = false; for (let y = 0; y < P.rows; y++) { const v = g[y * P.cols + x]; if (!v) gap = true; else if (gap) bad('pop: a bubble below a gap', t); } }
      const used = [...Array(P.cols).keys()].map(x => !!g[x]); if (used.some((u, x) => u && x && !used[x - 1])) bad('pop: an empty column left between others', t);
      if (taps > n) { bad('pop: a game that never ends', t); break; }
    }
    if (s >= P.goal) reach++; if (s === n) clears++;
  }
  if (reach < T * 0.8) bad('pop: the goal reached in only', reach, 'of', T, 'games tapped at random');
  console.log('bubble pop', { games: T, goalReached: reach, poolsCleared: clears, pearls, triesPerPool: (tries / T).toFixed(2) });
}

/* ---------- Lantern Link ---------- */
// A fresh frame always has a chain of three, and after every chain is lit it still does (the lanterns swap places
// when it would not). A chain only ever runs through touching lanterns of one colour, and a long one lights its
// neighbours too. A player who drags short, wandering chains fills the moon in most games.
{
  const T = 1500, L = C.LINK, n = L.cols * L.rows; let reach = 0, shuffles = 0, big = 0;
  for (let t = 0; t < T; t++) {
    const r = C.RNG(11000 + t), g = C.linkFill(r), pr = C.RNG(t); let s = 0;
    if (g.length !== n || g.some(v => v < 1 || v > L.hues)) bad('link: a frame with something odd in it', t);
    if (!C.linkFind(g)) bad('link: a fresh frame with no chain', t);
    for (let k = 0; k < L.chains; k++) {
      let ch = null;
      for (let a = 0; a < 40 && !ch; a++) { const c = [pr.int(0, n - 1)], want = pr.int(3, 6); while (c.length < want) { const o = []; for (let j = 0; j < n; j++) if (C.linkCan(g, c, j)) o.push(j); if (!o.length) break; c.push(pr.pick(o)); } if (c.length >= 3) ch = c; }
      ch = ch || C.linkFind(g); if (!ch) { bad('link: no chain to drag', t); break; }
      if (ch.some((j, i) => i && (g[j] !== g[ch[0]] || !C.linkNext(ch[i - 1], j)))) bad('link: a chain that is not one', t);
      const before = g.slice(), res = C.linkLight(g, ch, r); s += res.lit.length; if (res.shuffled) shuffles++;
      if (ch.length >= L.big) { big++; if (res.lit.length <= ch.length && before.some((_, j) => !ch.includes(j) && ch.some(c => C.linkNext(c, j)))) bad('link: a long chain that lit nothing beside it', t); }
      else if (res.lit.length !== ch.length) bad('link: a short chain that lit more than itself', t);
      if (g.some(v => v < 1 || v > L.hues)) bad('link: a frame left with a gap', t);
      if (!C.linkFind(g)) bad('link: a frame left with no chain', t);
    }
    if (s >= L.goal) reach++;
  }
  if (reach < T * 0.8) bad('link: the moon filled in only', reach, 'of', T, 'games');
  console.log('lantern link', { games: T, moonFull: reach, longChains: big, shuffles });
}

/* ---------- Ember Bounce ---------- */
// Every wall is mirrored, holds one caged little and has bricks to burn; the spark never leaves the field except past
// the leaf, a burned brick is gone and fog takes two touches. A player who follows the spark, with a little wobble,
// burns the goal's brambles in most games; a careless one loses all three sparks; and the leaf's aim means no game ever
// goes 30 seconds without burning something.
{
  const T = 1500, B = C.BOUNCE; let reach = 0, over = 0, walls = 0, freed = 0, helps = 0, lostAll = 0;
  for (let t = 0; t < 40; t++) for (let n = 0; n < 6; n++) {
    const g = C.bounceWall(500 + t, n);
    if (g.length !== B.cols * B.rows || g.some(v => v < 0 || v > 5 || v === 4)) bad('bounce: a wall with something odd in it', t, n);
    if (g.filter(v => v === 5).length !== 1) bad('bounce: a wall without exactly one caged little', t, n);
    for (let y = 0; y < B.rows; y++) for (let x = 0; x < B.cols; x++) if (!!g[y * B.cols + x] !== !!g[y * B.cols + B.cols - 1 - x]) bad('bounce: a wall not mirrored', t, n);
    if (C.bounceLeft(g) < 15) bad('bounce: a wall with too little to burn', t, n);
  }
  for (const careful of [true, false]) for (let t = 0; t < T; t++) {
    const s = C.bounceNew(1000 + t), r = C.RNG(t), skill = careful ? 0.16 : 0.5; let time = 0, aim = 0, err = 0, last = 0;
    while (time < 300 && s.sparks > 0) {
      const dt = 1 / 60; time += dt; if (s.held) C.bounceLaunch(s, r.f() - 0.5);
      if (s.vy > 0 && s.y > 0.5) { let tx = s.x + s.vx / s.vy * (B.py - s.y) + aim + err; tx = tx < 0 ? -tx : tx > 1 ? 2 - tx : tx; s.px += Math.max(-1.5 * dt, Math.min(1.5 * dt, tx - s.px)); }
      s.px = Math.max(B.pw, Math.min(1 - B.pw, s.px));
      const before = s.g.slice(), n0 = s.n;
      for (const e of C.bounceStep(s, dt)) {
        if (e.paddle) { aim = (r.f() - 0.5) * 0.16; err = (r.f() - 0.5) * skill; if (e.help) helps++; }
        if (e.k !== undefined) { last = time; if (s.n === n0 && (e.burnt ? s.g[e.k] !== 0 : (before[e.k] !== 3 || s.g[e.k] !== 4))) bad('bounce: a brick burned wrongly', t); }
        if (e.wall) { walls++; last = time; }
      }
      if (!s.held && (s.x < B.r - 1e-9 || s.x > 1 - B.r + 1e-9 || s.y < B.r - 1e-9)) { bad('bounce: the spark left the field', t); break; }
      if (!s.held && time - last > 30) { bad('bounce: 30 seconds without burning anything', t); break; }
    }
    if (careful) { if (s.score >= B.goal) reach++; if (s.sparks <= 0) over++; freed += s.freed; } else if (s.sparks <= 0) lostAll++;
  }
  if (reach < T * 0.75 || reach > T * 0.98) bad('bounce: the goal reached in', reach, 'of', T, 'careful games');
  if (lostAll < T * 0.95) bad('bounce: a careless player kept a spark in', T - lostAll, 'of', T, 'games');
  if (!freed || !helps) bad('bounce: no little ever freed, or the leaf never aimed', freed, helps);
  console.log('ember bounce', { games: T, goalReached: reach, sparksAllLost: over, carelessLostAll: lostAll, walls, freed, aimedByTheLeaf: helps });
}

/* ---------- Kite Tail ---------- */
// A ribbon never lands on the kite, its tail or a cloud, nor right beside the kite; a cloud never lands near the kite,
// on the ribbon or in the line it flies. A player who takes the shortest clear way to each ribbon reaches the goal in
// most games, and every game ends with the kite down.
{
  const T = 1500, K = C.KITE, D = [[0, -1], [1, 0], [0, 1], [-1, 0]], wrap = (x, y) => [(x + K.cols) % K.cols, (y + K.rows) % K.rows], key = (x, y) => y * K.cols + x;
  let reach = 0, gusts = 0, clouds = 0, crashes = { tail: 0, cloud: 0 };
  for (let t = 0; t < T; t++) {
    const s = C.kiteNew(100 + t); let steps = 0, nClouds = 0;
    while (!s.over && steps < 4000) {
      steps++; const taken = C.kiteTaken(s), h = s.body[0]; let nd = null;
      if (s.ribbon) {
        const prev = new Map([[key(...h), null]]), q = [h]; let end = null;
        while (q.length) { const c = q.shift(); if (c[0] === s.ribbon.x && c[1] === s.ribbon.y) { end = c; break; } for (const d of D) { const n = wrap(c[0] + d[0], c[1] + d[1]), k = key(...n); if (prev.has(k) || taken.has(k)) continue; prev.set(k, c); q.push(n); } }
        if (end) { let c = end, p = prev.get(key(...c)); while (p && (p[0] !== h[0] || p[1] !== h[1])) { c = p; p = prev.get(key(...c)); } nd = D.find(d => { const n = wrap(h[0] + d[0], h[1] + d[1]); return n[0] === c[0] && n[1] === c[1]; }); }
      }
      if (!nd) nd = D.find(d => !taken.has(key(...wrap(h[0] + d[0], h[1] + d[1])))) || s.dir;
      if (nd[0] !== s.dir[0] || nd[1] !== s.dir[1]) C.kiteTurn(s, nd);
      const dir = s.turns.length ? s.turns[0] : s.dir, e = C.kiteStep(s); if (e.gust) gusts++;
      if (e.crash) break;
      if (s.clouds.length > nClouds) { nClouds = s.clouds.length; clouds++; const cl = s.clouds[nClouds - 1], hh = s.body[0]; if (C.kiteDist(cl, hh) < 4) bad('kite: a cloud right by the kite', t); if (s.body.some(([x, y]) => x === cl[0] && y === cl[1])) bad('kite: a cloud on the tail', t); }
      if (s.ribbon) { const rb = s.ribbon; if (s.body.some(([x, y]) => x === rb.x && y === rb.y) || s.clouds.some(([x, y]) => x === rb.x && y === rb.y)) bad('kite: a ribbon on the kite, tail or a cloud', t); }
      if (new Set(s.body.map(([x, y]) => key(x, y))).size !== s.body.length) bad('kite: the tail through itself', t);
    }
    if (!s.over) bad('kite: a game that never ends', t); else crashes[s.over]++;
    if (s.score >= K.goal) reach++;
  }
  if (reach < T * 0.8) bad('kite: the goal reached in only', reach, 'of', T, 'games');
  if (!gusts || !clouds) bad('kite: no gusts or no clouds', gusts, clouds);
  console.log('kite tail', { games: T, goalReached: reach, gusts, clouds, crashes });
}

/* ---------- Peekaboo ---------- */
// Every round deals each face exactly twice; a cheeky swap only moves hidden leaves, once a round. A player who
// remembers what it has seen, forgetting a leaf now and then, finds the goal's pairs in most games, and every game ends.
{
  const T = 1500; let reach = 0, rounds = 0, swaps = 0;
  for (let t = 0; t < T; t++) {
    const s = C.peekNew(50 + t), r = C.RNG(t); let mem = new Map(), guard = 0, roundSwaps = 0;
    const check = () => { const n = {}; s.cards.forEach(q => { n[q.f] = (n[q.f] || 0) + 1; }); if (Object.values(n).some(v => v !== 2) || s.cards.length !== s.cols * s.rows) bad('peek: a face not dealt twice', t); };
    const flip = k => { const e = C.peekFlip(s, k); if (!e) bad('peek: a hidden leaf would not turn', t); else mem.set(k, s.cards[k].f); return e; };
    check();
    while (!s.over && guard++ < 3000) {
      const live = s.cards.map((q, k) => k).filter(k => !s.cards[k].done), seen = new Map(); let pair = null, e;
      for (const [k, f] of mem) { if (s.cards[k].done) continue; if (seen.has(f)) { pair = [seen.get(f), k]; break; } seen.set(f, k); }
      if (pair) { flip(pair[0]); e = flip(pair[1]); }
      else {
        const unk = live.filter(k => !mem.has(k)), a = unk.length ? r.pick(unk) : r.pick(live); if (!flip(a)) break;
        const m = [...mem].find(([k, f]) => k !== a && f === s.cards[a].f && !s.cards[k].done), u2 = live.filter(k => k !== a && !mem.has(k));
        e = flip(m ? m[0] : u2.length ? r.pick(u2) : r.pick(live.filter(k => k !== a)));
      }
      if (!e) break;
      if (e.miss) {
        const sw = C.peekHide(s);
        if (sw) { swaps++; roundSwaps++; if (roundSwaps > 1) bad('peek: more than one swap in a round', t); if (sw.some(k => s.cards[k].done)) bad('peek: a swap moved a found leaf', t); const fa = mem.get(sw[0]), fb = mem.get(sw[1]); mem.delete(sw[0]); mem.delete(sw[1]); if (fa !== undefined) mem.set(sw[1], fa); if (fb !== undefined) mem.set(sw[0], fb); }
        if (s.cards.some(q => q.up)) bad('peek: a leaf left up after a miss', t);
      }
      if (e.cleared) { rounds++; C.peekNext(s); check(); mem = new Map(); roundSwaps = 0; }
      for (const k of [...mem.keys()]) if (r.f() < 0.15) mem.delete(k);
    }
    if (!s.over) bad('peek: a game that never ends', t);
    if (s.found >= C.PEEK.goal) reach++;
  }
  if (reach < T * 0.75) bad('peek: the goal reached in only', reach, 'of', T, 'games');
  if (!swaps) bad('peek: the cheeky one never swapped');
  console.log('peekaboo', { games: T, goalReached: reach, rounds, swaps });
}

/* ---------- Seed to Starfruit ---------- */
// A slide keeps every tile but those that grow together (two make one of the next stage; two starfruits burst), and
// weeds never move. A player who picks the swipe that scores most and leaves most beds empty reaches the goal in most
// games, and every game ends.
{
  const T = 1500, M = C.MERGE, dirs = Object.keys(C.MERGE_DIRS); let reach = 0, weeds = 0, bursts = 0, stars = 0;
  const worth = g => g.reduce((t, v) => t + (v > 0 ? 2 ** v : 0), 0);
  for (let t = 0; t < T; t++) {
    const s = C.mergeNew(10 + t), r = C.RNG(t); let guard = 0;
    if (s.g.filter(v => v > 0).length !== 2) bad('merge: a bed that does not start with two', t);
    while (!s.over && guard++ < 5000) {
      let pick = null, bv = -1e9;
      for (const d of dirs) { const res = C.mergeSlide(s.g, d); if (!res.moved) continue; const v = res.pts + res.g.filter(x => x === 0).length * 6 + (d === 'down' || d === 'left' ? 5 : 0) + r.f(); if (v > bv) { bv = v; pick = d; } }
      if (!pick) { bad('merge: no swipe left but the game goes on', t); break; }
      const before = s.g.slice(), res = C.mergeSlide(before, pick);
      if (worth(res.g) + res.grew.filter(e => e.burst).length * 2 ** (M.star + 1) !== worth(before)) bad('merge: a slide lost or made something', t);
      if (before.some((v, k) => (v === M.WEED) !== (res.g[k] === M.WEED))) bad('merge: a weed moved', t);
      const e = C.mergeMove(s, pick); if (!e) { bad('merge: a swipe that moves did nothing', t); break; }
      if (e.weed >= 0) weeds++; bursts += e.grew.filter(q => q.burst).length;
      if (!e.over && !C.mergeCan(s.g)) bad('merge: stuck but not over', t);
    }
    if (!s.over) bad('merge: a game that never ends', t);
    if (s.best >= M.star) stars++;
    if (s.score >= M.goal) reach++;
  }
  if (reach < T * 0.8) bad('merge: the goal reached in only', reach, 'of', T, 'games');
  if (!weeds || !bursts) bad('merge: no weeds or no starbursts', weeds, bursts);
  console.log('seed to starfruit', { games: T, goalReached: reach, starfruitGrown: stars, weeds, starbursts: bursts });
}

/* ---------- Gloom Peek ---------- */
// Every plan keeps one pop to a burrow at a time, with a moment between, and never more than three up together. A
// quick player, and an ordinary one (0.6 seconds to see and tap), calm the goal's glooms in nearly every game; a very
// slow one (a second) lets five slip in most.
{
  const T = 1500, W = C.WHACK; let reach = 0, ordinary = 0, slowOver = 0, pops = 0, littles = 0;
  for (let t = 0; t < T; t++) {
    const plan = C.whackPlan(700 + t); pops += plan.length; littles += plan.filter(p => p.who === 'little').length;
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i]; if (p.t < 0 || p.t > W.secs || p.up <= 0.3 || p.h < 0 || p.h >= W.holes) bad('whack: an odd pop', t, i);
      if (plan.filter(q => q.t <= p.t && q.t + q.up > p.t).length > W.most) bad('whack: more than three up at once', t);
      if (plan.some((q, j) => j < i && q.h === p.h && q.t + q.up + 0.2 > p.t)) bad('whack: two in one burrow at once', t);
    }
    for (const [react, gap] of [[0.4, 0.3], [0.6, 0.45], [1.0, 0.7]]) {
      const done = new Set(), r = C.RNG(t); let score = 0, slips = 0, free = 0, over = false;
      for (let clock = 0; clock < W.secs; clock += 1 / 60) {
        if (clock >= free) { const up = plan.map((p, i) => [p, i]).filter(([p, i]) => !done.has(i) && p.who === 'gloom' && clock >= p.t + react && clock < p.t + p.up).sort((a, b) => a[0].t + a[0].up - b[0].t - b[0].up); if (up.length) { done.add(up[0][1]); score++; free = clock + gap * (0.8 + r.f() * 0.4); } }
        for (let i = 0; i < plan.length; i++) { const p = plan[i]; if (!done.has(i) && p.who === 'gloom' && clock >= p.t + p.up) { done.add(i); slips++; } }
        if (slips >= W.slips) { over = true; break; }
      }
      if (react < 0.5 && score >= W.goal) reach++; if (react > 0.5 && react < 0.9 && score >= W.goal) ordinary++; if (react > 0.9 && over) slowOver++;
    }
  }
  if (reach < T * 0.9) bad('whack: the goal reached in only', reach, 'of', T, 'quick games');
  if (ordinary < T * 0.9) bad('whack: the goal reached in only', ordinary, 'of', T, 'ordinary games');
  if (slowOver < T * 0.5) bad('whack: a slow player let five slip in only', slowOver, 'of', T);
  if (littles < pops * 0.1 || littles > pops * 0.26) bad('whack: littles in', littles, 'of', pops, 'pops');
  console.log('gloom peek', { games: T, goalReached: reach, slowPlayerSlippedFive: slowOver, popsPerGame: (pops / T).toFixed(1), littlesPerGame: (littles / T).toFixed(1) });
}

/* ---------- Pebble Putt ---------- */
// Every hole has a tee and a burrow on open lawn, hedges all round, and can be sunk in four shots (its par less one).
// A player who picks the best shot it can find and then misses it by a little reaches the goal in most rounds.
{
  const T = 600, P = C.PUTT; let reach = 0, pars = {}, ponds = 0, early = 0;
  for (let t = 0; t < T; t++) {
    let score = 0, ups = 0;
    for (let n = 0; n < P.holes && ups < P.pickups; n++) {
      const h = C.puttHole(500 + t, n), far = C.puttFar(h), r = C.RNG(t * 10 + n); pars[h.par] = (pars[h.par] || 0) + 1;
      if (C.puttAt(h, ...h.tee) !== '.' || C.puttAt(h, ...h.cup) !== '.') bad('putt: a tee or burrow not on the lawn', t, n);
      for (let x = 0; x < P.cols; x++) for (const y of [0, P.rows - 1]) if (C.puttAt(h, x + 0.5, y + 0.5) !== '#') bad('putt: a course open at the edge', t, n);
      if (h.par < 2 || h.par > 5) bad('putt: an odd par', h.par);
      let at = { x: h.tee[0], y: h.tee[1] }, strokes = 0, sunk = false;
      while (!sunk && strokes < h.par + P.over) {
        strokes++; let best = null, bf = 1e9;
        for (const sh of C.puttShots(36, 6)) { const s = { x: at.x, y: at.y, vx: Math.cos(sh.a) * sh.p * P.most, vy: Math.sin(sh.a) * sh.p * P.most }, e = C.puttRoll(h, s), f = e === 'cup' ? -1 : e === 'pond' ? 50 : far(s.x, s.y); if (f < bf) { bf = f; best = sh; } }
        const a = best.a + (r.f() - 0.5) * 0.1, p = Math.min(1, best.p * (1 + (r.f() - 0.5) * 0.15));
        const s = { x: at.x, y: at.y, vx: Math.cos(a) * p * P.most, vy: Math.sin(a) * p * P.most }, e = C.puttRoll(h, s);
        if (e === 'cup') sunk = true; else if (e === 'pond') { strokes++; ponds++; } else { at = { x: s.x, y: s.y }; if (C.puttAt(h, s.x, s.y) === '#') bad('putt: the pebble came to rest in a hedge', t, n); }
      }
      if (!sunk) ups++; score += C.puttPoints(h.par, strokes, !sunk);
    }
    if (ups >= P.pickups) early++;
    if (score >= P.goal) reach++;
  }
  if (reach < T * 0.8) bad('putt: the goal reached in only', reach, 'of', T, 'rounds');
  console.log('pebble putt', { rounds: T, goalReached: reach, endedEarly: early, pars, ponds });
}

/* ---------- Brook Hop ---------- */
// Every crossing's brook is fair: each lane has its logs or pads no more than two cells apart, all the way round, no pad
// dips on the first crossing nor ever with a frog on it, and the gloom rides one log only on the second crossing. Two
// players, one who looks a few hops ahead and re-thinks every 0.3 seconds and an ordinary one who looks one hop ahead
// every 0.6 seconds, both heading for the nearest empty burrow, finish both crossings in nearly every game, and the
// game ends there.
{
  const H = C.HOP; let glooms = 0;
  for (let t = 0; t < 300; t++) for (let n = 0; n < H.crossings; n++) {
    const lanes = C.hopLanes(400 + t, n);
    for (const row of H.water) {
      const lane = lanes[row]; if (!lane || !lane.plats.length) { bad('hop: an empty lane', t, n, row); continue; }
      const ps = lane.plats; let worst = ps[0].x0 + lane.L - (ps[ps.length - 1].x0 + ps[ps.length - 1].len);
      for (let k = 1; k < ps.length; k++) worst = Math.max(worst, ps[k].x0 - (ps[k - 1].x0 + ps[k - 1].len));
      if (worst > 2) bad('hop: a gap of', worst.toFixed(2), 'cells', t, n, row);
      if (ps.some(p => p.x0 + p.len > lane.L + H.track / 2)) bad('hop: a platform wraps where it can be seen', t, n, row);
      for (const p of ps) if (p.kind !== 'pad' || !n) for (let s = 0; s < H.every * 2; s += 0.1) if (C.hopSunk(p, s, true)) { bad('hop: a pad dipped that never should', t, n, p.kind); break; }
      if (lane.gloom !== undefined) { glooms++; if (!n || lane.plats[lane.gloom].kind !== 'log') bad('hop: a gloom where it should not be', t, n, row); }
    }
    if (n && !Object.values(lanes).some(l => l.gloom !== undefined)) bad('hop: no gloom on the second crossing', t, n);
  }
  const T = 150, A = [[0, -1], [-1, 0], [1, 0], [0, 1], [0, 0]], copy = s => ({ ...s, homes: s.homes.slice() });
  for (const [react, depth] of [[0.3, 3], [0.6, 1]]) {
    const steps = Math.round(react * 30);
    const run = s => { for (let k = 0; k < steps && !s.over; k++) { const f = C.hopTick(s, 1 / 30); if (f && f.splash) return false; } return true; };
    const look = (s, d) => {
      if (s.won) return 1e6;
      if (!d) {
        const aim = Math.min(...H.homes.filter((c, k) => !s.homes[k]).map(c => Math.abs(s.x - c - 0.5)));
        return -s.row * 10 + s.home * 100 - aim * 2 - (s.lanes[s.row] ? Math.max(0, 1.5 - Math.min(s.x, H.cols - s.x)) * 3 : 0);
      }
      let best = -1e9;
      for (const [dx, dy] of A) { const c = copy(s); if (dx || dy) { const e = C.hopMove(c, dx, dy); if (!e || e.blocked || e.splash) continue; if (e.home !== undefined) { best = Math.max(best, 1000 * c.home + d); continue; } } if (run(c)) best = Math.max(best, look(c, d - 1)); }
      return best;
    };
    let won = 0, homes = 0, why = {}, secs = 0;
    for (let t = 0; t < T; t++) {
      const s = C.hopNew(900 + t); let time = 0, next = 0;
      while (!s.over && time < 300) {
        time += 1 / 30;
        if (time >= next) {
          next = time + react; let bv = -1e9, bm = [0, 0];
          for (const [dx, dy] of A) { const c = copy(s); if (dx || dy) { const e = C.hopMove(c, dx, dy); if (!e || e.blocked || e.splash) continue; if (e.home !== undefined) { bm = [dx, dy]; break; } } if (!run(c)) continue; const v = look(c, depth) + (dy < 0 ? 1 : 0); if (v > bv) { bv = v; bm = [dx, dy]; } }
          if (bm[0] || bm[1]) { const e = C.hopMove(s, bm[0], bm[1]); if (e && e.splash) bad('hop: the player hopped into the water when it looked safe', t); }
        }
        const e = C.hopTick(s, 1 / 30); if (e && e.splash) why[e.splash] = (why[e.splash] || 0) + 1;
      }
      if (s.won && s.home !== H.goal) bad('hop: finished without every little home', t);
      if (s.won) won++; homes += s.home; secs += time;
    }
    if (won < T * 0.9) bad('hop: both crossings done in only', won, 'of', T, 'games, reacting in', react, 's');
    console.log('brook hop', { react, games: T, finished: won, homesAverage: +(homes / T).toFixed(2), secondsAverage: Math.round(secs / T), splashes: why, glooms });
  }
}

/* ---------- What the Wind Moved ---------- */
// Every picture's five changes are real and fair: five of them, at least three kinds, every spot inside the picture and
// far enough from the others that one tap never finds two, nothing in either picture overlapping, and each change
// shows (a thing gone or blown in, a colour, a size or a mood different). A tap anywhere within reach finds it.
{
  const W = C.WIND, T = 3000; let kinds = {};
  const overlap = list => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (C.windDist(C.windSpot(list[i]), C.windSpot(list[j])) < Math.max(0.05, 0.5 * (list[i].s + list[j].s) * 0.55)) return true; return false; };
  for (let t = 0; t < T; t++) {
    const n = t % 5, who = 1 + t % 4, before = C.windScene(700 + t, n, who), d = C.windChanges(700 + t, n, before), ch = d.changes;
    if (ch.length !== W.changes) { bad('wind: not five changes', t, ch.length); continue; }
    if (new Set(ch.map(c => c.type)).size < 3) bad('wind: too few kinds of change', t, ch.map(c => c.type));
    if (before.filter(o => o.k === 'who').length !== who) bad('wind: the wrong number of creatures', t);
    if (overlap(before) || overlap(d.after)) bad('wind: things on top of each other', t);
    ch.forEach((c, i) => {
      kinds[c.type] = (kinds[c.type] || 0) + 1;
      if (c.x < 0.05 || c.x > 0.95 || c.y < 0.04 || c.y > W.tall - 0.03) bad('wind: a change at the edge', t, c);
      ch.forEach((e, j) => { if (j > i && Math.hypot(c.x - e.x, c.y - e.y) < 2 * W.hit * 0.85) bad('wind: two changes too close', t); });
      const was = c.i !== undefined ? before[c.i] : null, now = d.after.find(o => Math.abs(C.windSpot(o).x - c.x) < 1e-9 && Math.abs(C.windSpot(o).y - c.y) < 1e-9);
      if (c.type === 'gone' && (now || !was)) bad('wind: a thing gone is still there', t);
      if (c.type === 'new' && (!now || before.some(o => o.x === now.x && o.y === now.y))) bad('wind: a thing blown in is missing', t);
      if (c.type === 'colour' && (!now || now.c === was.c || Math.abs(now.c - was.c) < 2 && Math.abs(now.c - was.c) > W.COLOURS - 2)) bad('wind: a colour that did not change enough', t);
      if (c.type === 'big' && (!now || now.s < was.s * 1.5)) bad('wind: a thing not grown', t);
      if (c.type === 'doze' && (!now || now.mood !== 'sleep' || was.mood === 'sleep')) bad('wind: a creature not dozing', t);
      // taps a little off the spot find it, and only it
      const r = C.RNG(t * 10 + i), a = r.f() * Math.PI * 2, x = c.x + Math.cos(a) * W.hit * 0.8, y = c.y + Math.sin(a) * W.hit * 0.8;
      if (C.windHit(ch, ch.map(() => false), x, y) !== i) bad('wind: a tap near a change missed it', t, i);
    });
    const found = ch.map((c, i) => i < 2);
    if (C.windHit(ch, found, ch[0].x, ch[0].y) !== -1 || !C.windFound(ch, found, ch[0].x, ch[0].y)) bad('wind: a found change found again', t);
  }
  console.log('what the wind moved', { pictures: T, changes: kinds });
}

if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
console.log('ALL CHECKS PASSED');
