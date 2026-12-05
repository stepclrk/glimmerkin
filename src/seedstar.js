/* ===== Little game: Seed to Starfruit, a Sproutling's second game. Swipe the bed; two the same grow into the next ===== */
const MERGE_NAMES = ['', 'Seed', 'Sprout', 'Bud', 'Flower', 'Berry', 'Starfruit'];
function drawGrowAt(c, v, x, y, s) {
  if (v === 1) { c.fillStyle = '#8a5a2a'; c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.18, s * 0.12, 0.4, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x - s * 0.05, y, s * 0.05, s * 0.025, 0.4, 0, TAU); c.fill(); return; }
  if (v === 2) { c.strokeStyle = '#3f8a2a'; c.lineWidth = Math.max(2, s * 0.05); c.beginPath(); c.moveTo(x, y + s * 0.25); c.lineTo(x, y - s * 0.05); c.stroke(); c.fillStyle = '#6ccf4a'; c.beginPath(); c.ellipse(x - s * 0.12, y - s * 0.08, s * 0.13, s * 0.06, -0.5, 0, TAU); c.ellipse(x + s * 0.12, y - s * 0.12, s * 0.13, s * 0.06, 0.5, 0, TAU); c.fill(); c.fillStyle = '#8a5a2a'; c.beginPath(); c.ellipse(x, y + s * 0.27, s * 0.2, s * 0.06, 0, 0, TAU); c.fill(); return; }
  if (v === 3 || v === 4) { drawFlower(c, FLOWER_IDS[0], x, y + s * 0.34, s * (v === 3 ? 1.25 : 1.0), 1, v === 3 ? 2.2 : 3); return; }
  if (v === 5) { drawItem(c, { k: 'berry', el: 'bloom' }, x, y + s * 0.05, s * 1.5, 0); return; }
  glow(c, x, y, s * 0.6, 48, 100, 70, 0.6); c.fillStyle = '#ffd24a'; c.strokeStyle = '#a2621a'; c.lineWidth = 1.5; starPath(c, x, y, s * 0.34, s * 0.16, 5, -Math.PI / 2); c.fill(); c.stroke();
}
GAMES.merge = {
  name: 'Seed to Starfruit', kind: 'bloom', rule: 'Merge',
  line: 'Swipe the bed so that two of a kind meet and grow, from seed all the way to starfruit.',
  hint: 'Swipe to slide everything. Two the same that meet grow into the next.',
  ends: 'The game ends when no swipe would move anything.',
  text: 'A swipe slides everything in the bed as far as it will go. Two of the same that meet grow into the next: seed, sprout, bud, flower, berry, starfruit. Two starfruits that meet burst into stardust and leave the bed empty. After every swipe a new seed comes up. Now and then a gloom weed takes a bed: nothing slides through it, and it goes once two things have grown beside it. The game ends when no swipe would move anything. Score 600 to reach the goal.',
  icon(c, x, y, r) { drawGrowAt(c, 2, x - r * 0.45, y - r * 0.3, r * 0.9); drawGrowAt(c, 6, x + r * 0.4, y + r * 0.25, r * 1.1); },
  best: s => 'a score of ' + s,
  start(b) { b.s = mergeNew(b.seed); b.done = 0; b.anim = null; b.pop = {}; b.drag = null; this.layout(b); bonusCount(this.left(b)); },
  layout(b) { const top = b.y + 120, N = MERGE.n, cell = Math.min(90, (b.w - 48) / N, (b.y + b.h - top - 70) / N); b.cell = cell; b.gx = b.x + (b.w - cell * N) / 2; b.gy = top + 10; },
  left(b) { return 'Score ' + b.s.score; },
  pos(b, k) { const N = MERGE.n; return { x: b.gx + (k % N + 0.5) * b.cell, y: b.gy + (Math.floor(k / N) + 0.5) * b.cell }; },
  down(b, pt) { b.drag = { x: pt.x, y: pt.y }; },
  up(b, pt) {
    const d = b.drag; b.drag = null; if (!d || b.done) return; const dx = pt.x - d.x, dy = pt.y - d.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    this.swipe(b, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  },
  swipe(b, dir) {
    if (b.anim) this.finish(b); const s = b.s, prev = s.g.slice(), e = mergeMove(s, dir);
    if (!e) { sfx('no'); bonusHint('Nothing can slide that way. Try another.'); return; }
    b.played = true; b.anim = { prev, from: e.from, t: 0, e }; sfx('slide'); bonusCount(this.left(b));
  },
  /* The slide has played out: show what grew. */
  finish(b) {
    const e = b.anim.e; b.anim = null;
    for (const g of e.grew) { const m = this.pos(b, g.k); b.pop[g.k] = 1;
      if (g.burst) { burst(m.x, m.y, 24, 48, { kind: 'star', v: 160, size: 5 }); floatText(m.x, m.y, 'Starburst! +' + MERGE.burst, '#ffe58a'); sfx('win'); }
      else { burst(m.x, m.y, 8, 110, { v: 80, size: 3 }); floatText(m.x, m.y, MERGE_NAMES[g.v] + ' +' + 2 ** g.v, '#e8ffd8'); sfx(g.v >= 5 ? 'skill' : 'grow'); } }
    if (e.seed >= 0) b.pop[e.seed] = 0.6;
    for (const q of e.gone) { const m = this.pos(b, q); burst(m.x, m.y, 14, 150, { v: 100, size: 3 }); bonusHint('The gloom weed wilts away.'); }
    if (e.weed >= 0) bonusHint('A gloom weed has taken a bed. Grow two things beside it to clear it.');
    if (e.over) { b.done = T; bonusHint('No swipe would move anything now. ' + this.best(b.s.score).replace(/^a/, 'A') + '.'); }
  },
  draw(b, c, dt) {
    const sp = bonusSpeed(), s = b.s, N = MERGE.n, cell = b.cell, W = cell * N;
    if (b.anim) { b.anim.t += dt * sp / 0.12; if (b.anim.t >= 1) this.finish(b); }
    for (const k in b.pop) { b.pop[k] -= dt * sp * 4; if (b.pop[k] <= 0) delete b.pop[k]; }
    const bg = c.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#24452c'); bg.addColorStop(1, '#3d3a22'); c.fillStyle = bg; c.fillRect(0, 0, VW, VH);
    // the ladder of growth, and the score
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 100, 14); c.fill();
    for (let v = 1; v <= 6; v++) { const x = b.x + 16 + (b.w - 32) * (v - 0.5) / 6; drawGrowAt(c, v, x, py + 24, 30); c.fillStyle = v <= s.best || v === 1 ? '#e9dcff' : 'rgba(233,220,255,.4)'; c.font = '800 10px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(MERGE_NAMES[v], x, py + 48); }
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#fff1cf'; c.fillText(s.score >= MERGE.goal ? 'Score ' + s.score + '. Keep going!' : 'Score ' + s.score + ' of ' + MERGE.goal, b.x + 32, py + 68);
    const mw = b.w - 64; c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + 32, py + 80, mw, 11, 6); c.fill(); c.fillStyle = hsl(110, 70, 55); rrect(c, b.x + 32, py + 80, Math.max(11, mw * Math.min(1, s.score / MERGE.goal)), 11, 6); c.fill();
    // the bed
    c.fillStyle = '#5a3a24'; rrect(c, b.gx - 8, b.gy - 8, W + 16, W + 16, 16); c.fill();
    for (let k = 0; k < N * N; k++) { const m = this.pos(b, k); c.fillStyle = '#46301c'; rrect(c, m.x - cell / 2 + 3, m.y - cell / 2 + 3, cell - 6, cell - 6, 10); c.fill(); }
    const a = b.anim, grid = a ? a.prev : s.g, u = a ? 1 - (1 - a.t) * (1 - a.t) : 1;
    for (let k = 0; k < N * N; k++) {
      const v = grid[k]; if (!v) continue; let m = this.pos(b, k);
      if (v === MERGE.WEED) { drawGloom(c, { g: 1 }, m.x, m.y + cell * 0.34, cell * 0.72, T); const h = s.hits[k] || 0; for (let i = 0; i < h; i++) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(m.x - cell * 0.2 + i * 10, m.y - cell * 0.25); c.lineTo(m.x - cell * 0.12 + i * 10, m.y - cell * 0.05); c.stroke(); } continue; }
      if (a && a.from[k] !== undefined) { const t = this.pos(b, a.from[k]); m = { x: m.x + (t.x - m.x) * u, y: m.y + (t.y - m.y) * u }; }
      const sc = 1 + (b.pop[k] || 0) * 0.25; drawGrowAt(c, v, m.x, m.y, cell * 0.72 * sc);
    }
    drawCreature(c, b.f.L, b.gx + W - 20, b.gy + W + 60, 42, T, { mood: a ? 'happy' : null, look: { x: -0.6, y: -0.6 } });
    if (b.done && T - b.done > 1.4 / sp) bonusEnd(false);
  },
  end(b) { const s = b.s.score; return { score: s, goal: MERGE.goal, label: this.best(s).replace(/^a/, 'A') + (b.s.best >= MERGE.star ? ', ' + (b.s.bursts ? b.s.bursts + (b.s.bursts === 1 ? ' starburst' : ' starbursts') : 'a starfruit grown') : ', up to ' + MERGE_NAMES[b.s.best || 1].toLowerCase()), line: s >= MERGE.goal ? b.l.name + ' does a little dance in the soil.' : s ? b.l.name + ' loved watching everything grow.' : 'The bed waits for next time.' }; }
};
