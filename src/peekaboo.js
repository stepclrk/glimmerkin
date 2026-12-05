/* ===== Little game: Peekaboo, a Lanternbug's game. Littles hide in pairs under leaves; find each one's twin ===== */
function drawPeekLeaf(c, x, y, r, seed, a) {
  c.save(); c.translate(x, y); c.rotate(((seed * 7) % 5 - 2) * 0.08); if (a !== undefined) c.globalAlpha = a;
  c.fillStyle = hsl(108 + (seed * 13) % 30, 50, 34); c.beginPath(); c.ellipse(0, 0, r, r * 0.86, 0.5, 0, TAU); c.fill();
  c.strokeStyle = hsl(110, 40, 22); c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.68, r * 0.5); c.lineTo(r * 0.68, -r * 0.5); c.stroke();
  c.lineWidth = 1; for (const u of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(r * u * 1.4, -r * u * 1.0); c.lineTo(r * u * 1.4 + r * 0.25, -r * u + r * 0.25); c.stroke(); }
  c.restore();
}
GAMES.peek = {
  name: 'Peekaboo', kind: 'glow', rule: 'Pairs',
  line: 'Your littles hide in pairs under leaves. Turn two at a time to find each one\'s twin.',
  hint: 'Tap a leaf to peek under it, then another. Two the same stay found.',
  ends: 'The game ends when all three rounds are cleared, or when the misses run out.',
  text: 'Littles hide in pairs under the leaves: your own, and a few visitors. Tap a leaf to peek, then another. Two the same stay found; two that differ cost a miss and hide again. Watch out for the cheeky one: the first time it hides again, it swaps places with another leaf, and you can see which. The shy one peeks out now and then. Find every pair to start a bigger round, which gives back some misses; clear all three rounds to finish. You have ten misses, and the game ends early if they run out. Find 14 pairs to reach the goal.',
  icon(c, x, y, r) { drawPeekLeaf(c, x - r * 0.4, y + r * 0.2, r * 0.48, 1); drawPeekLeaf(c, x + r * 0.42, y - r * 0.1, r * 0.48, 3); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.48, y + r * 0.5, r * 0.08, 0, TAU); c.arc(x - r * 0.3, y + r * 0.5, r * 0.08, 0, TAU); c.fill(); },
  best: s => s + (s === 1 ? ' pair found' : ' pairs found'),
  start(b) {
    b.s = peekNew(b.seed); b.done = 0; b.wait = 0; b.swap = null; b.next = 0;
    // faces that are easy to tell apart: one of your littles of each kind, then visitors of each kind, then twins
    const r = RNG(b.seed + 3), own = [];
    for (const k of ELS) { const l = S.littles.find(q => q.kind === k && !q.kind2); own.push(l ? { L: lookOf(l), name: l.name, p: persona(l) } : { L: lookFor(k, r.int(1, 99999)), name: '', p: '' }); }
    for (let i = 0; own.length < 10; i++) own.push({ L: lookFor(ELS[i], r.int(1, 99999), ELS[(i + 3) % ELS.length]), name: '', p: '' });
    r.shuffle(own);
    b.cast = own; this.deal(b); this.layout(b);
  },
  /* After each deal, a cheeky little of yours plays the cheeky one, and a shy one the shy one, when you have them. */
  deal(b) {
    const s = b.s, f = b.cast.slice(0, s.pairs); b.faces = f;
    for (const [want, at] of [['cheeky', s.cheeky], ['shy', s.shy]]) { const j = f.findIndex(q => q.p === want); if (j >= 0 && j !== s.cheeky && j !== s.shy) [f[j], f[at]] = [f[at], f[j]]; }
    this.layout(b); bonusCount(this.left(b));
  },
  layout(b) { if (!b.s) return; const top = b.y + 62, C = b.s.cols, R = b.s.rows, cell = Math.min(86, (b.w - 24) / C, (b.y + b.h - top - 10) / R); b.cell = cell; b.gx = b.x + (b.w - cell * C) / 2; b.gy = top + Math.max(0, (b.y + b.h - top - cell * R) / 2 - 10); },
  left(b) { const n = b.s.misses; return n === 1 ? '1 miss left' : n + ' misses left'; },
  mid(b, k) { const C = b.s.cols; return { x: b.gx + (k % C + 0.5) * b.cell, y: b.gy + (Math.floor(k / C) + 0.5) * b.cell }; },
  at(b, pt) { const C = b.s.cols, i = Math.floor((pt.x - b.gx) / b.cell), j = Math.floor((pt.y - b.gy) / b.cell); return i >= 0 && j >= 0 && i < C && j < b.s.rows ? j * C + i : -1; },
  faceName(b, f) { const q = b.faces[f]; return q && q.name ? q.name : 'A visitor'; },
  up(b, pt, tap) {
    if (!tap || b.done || b.wait || b.next) return; const k = this.at(b, pt); if (k < 0) return;
    const e = peekFlip(b.s, k); if (!e) return; b.played = true; const m = this.mid(b, k); sfx('pick'); burst(m.x, m.y, 6, 110, { v: 60, size: 2.5 });
    if (e.pair !== undefined) {
      sfx('skill'); floatText(m.x, m.y, 'A pair!', '#e8ffd8'); burst(m.x, m.y, 14, 50, { kind: 'star', v: 120, size: 4 });
      if (e.cleared && b.s.round + 1 >= PEEK.rounds.length) { b.wait = 0; b.done = T; sfx('win'); bonusHint('All three rounds cleared! ' + this.best(b.s.found).replace(/^\w/, m => m.toUpperCase()) + '.'); }
      else if (e.cleared) { b.next = 1.2; bonusHint('Every pair found! A bigger round is coming, with ' + Math.max(2, PEEK.back - b.s.round) + ' misses back.'); } else bonusHint(GAMES.peek.hint);
    } else if (e.miss) {
      sfx('no'); bonusCount(this.left(b)); b.wait = 0.9;
      if (e.over) { bonusHint('No misses left. ' + this.best(b.s.found) + '.'); }
    }
  },
  tick(b, dt) {
    const sp = bonusSpeed(), s = b.s; if (b.swap) { b.swap.t += dt * sp * 2; if (b.swap.t >= 1) b.swap = null; }
    if (b.done) return;
    if (b.wait) { b.wait = Math.max(0, b.wait - dt * sp); if (!b.wait) { if (s.over) { b.done = T; return; } const sw = peekHide(s); if (sw) { b.swap = { a: sw[0], b: sw[1], t: 0 }; sfx('slide'); bonusHint(this.faceName(b, s.cards[sw[1]].f) + ', the cheeky one, swapped places with another leaf! Watch where it went.'); } } }
    if (b.next) { b.next = Math.max(0, b.next - dt * sp); if (!b.next) { peekNext(s); this.deal(b); sfx('gate'); bonusHint('Round ' + (s.round + 1) + ': ' + s.pairs + ' pairs to find.'); } }
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    const s = b.s, cell = b.cell, C = s.cols;
    const bg = c.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#142640'); bg.addColorStop(1, '#1f3d2c'); c.fillStyle = bg; c.fillRect(0, 0, VW, VH);
    const rs = RNG(b.seed); for (let i = 0; i < 40; i++) { const a = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(T * (1 + rs.f() * 2) + i)); c.fillStyle = 'rgba(255,248,200,' + a.toFixed(2) + ')'; c.fillRect(rs.f() * VW, b.y + rs.f() * b.h * 0.5, 1.6, 1.6); }
    // pairs found, misses left as little lights
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 50, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf'; c.fillText(s.found >= PEEK.goal ? s.found + ' pairs. Keep going!' : 'Pairs ' + s.found + ' of ' + PEEK.goal, b.x + 32, py + 16);
    for (let i = 0; i < PEEK.misses; i++) { const x = b.x + 36 + i * Math.min(20, (b.w - 80) / PEEK.misses), on = i < s.misses; if (on) glow(c, x, py + 35, 9, 50, 100, 70, 0.5); c.fillStyle = on ? '#ffe58a' : 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(x, py + 35, 4.5, 0, TAU); c.fill(); }
    // the little lighting the leaves from above
    drawCreature(c, b.f.L, b.x + b.w - 44, py + 46, 38, T, { mood: 'happy', look: { x: -0.6, y: 0.6 } });
    const sw = b.swap, ease = sw ? 0.5 - 0.5 * Math.cos(sw.t * Math.PI) : 0;
    s.cards.forEach((q, k) => {
      let m = this.mid(b, k);
      if (sw && (k === sw.a || k === sw.b)) { const o = this.mid(b, k === sw.a ? sw.b : sw.a); m = { x: o.x + (m.x - o.x) * ease, y: o.y + (m.y - o.y) * ease - Math.sin(sw.t * Math.PI) * cell * 0.4 }; }
      const r = cell * 0.44, face = b.faces[q.f];
      if (q.done || q.up) {
        c.fillStyle = q.done ? 'rgba(140,220,140,.2)' : 'rgba(255,240,200,.14)'; rrect(c, m.x - r, m.y - r, r * 2, r * 2, 12); c.fill();
        if (q.up) glow(c, m.x, m.y, cell * 0.55, 50, 100, 70, 0.28);
        drawCreature(c, face.L, m.x, m.y + r * 0.7, cell * 0.6, T, { mood: q.done ? 'happy' : null });
        return;
      }
      drawPeekLeaf(c, m.x, m.y, r, k);
      if (q.f === s.shy && !sw) { const ph = (T * 0.6 + k * 1.7) % 6; if (ph < 1.2) { const a = Math.sin(ph / 1.2 * Math.PI); c.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; c.beginPath(); c.arc(m.x - r * 0.18, m.y + r * 0.6, r * 0.08, 0, TAU); c.arc(m.x + r * 0.1, m.y + r * 0.6, r * 0.08, 0, TAU); c.fill(); } }
    });
    if (b.done && T - b.done > 1.2 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.s.found; return { score: s, goal: PEEK.goal, label: this.best(s), line: s >= PEEK.goal ? b.l.name + ' glows brighter with every pair.' : s ? b.l.name + ' loved every peek.' : 'The leaves wait for next time.' }; }
};
