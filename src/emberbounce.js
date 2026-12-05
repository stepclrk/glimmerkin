/* ===== Little game: Ember Bounce, a Cinderkit's game. Bounce a spark off a leaf to burn a bramble wall ===== */
function drawSparkAt(c, x, y, r, a) { glow(c, x, y, r * 3.4, 30, 100, 62, 0.75 * (a === undefined ? 1 : a)); c.fillStyle = '#fff1b0'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill(); }
function drawBrambleAt(c, x, y, w, h, v, seed) {
  if (v === 3 || v === 4) {
    c.fillStyle = 'rgba(70,40,110,.92)'; rrect(c, x, y, w, h, h * 0.35); c.fill(); glow(c, x + w / 2, y + h / 2, w * 0.6, 270, 70, 40, 0.3);
    c.fillStyle = '#e8d9ff'; c.beginPath(); c.arc(x + w * 0.38, y + h * 0.5, Math.max(1.5, h * 0.11), 0, TAU); c.arc(x + w * 0.62, y + h * 0.5, Math.max(1.5, h * 0.11), 0, TAU); c.fill();
    if (v === 4) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + w * 0.12, y + h * 0.2); c.lineTo(x + w * 0.24, y + h * 0.55); c.lineTo(x + w * 0.18, y + h * 0.85); c.stroke(); }
    return;
  }
  c.fillStyle = '#4c3a1e'; rrect(c, x, y, w, h, h * 0.32); c.fill(); c.strokeStyle = '#6f8a32'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + 3, y + h * 0.7); c.bezierCurveTo(x + w * 0.3, y + (seed % 2 ? 0 : h), x + w * 0.6, y + (seed % 2 ? h : 0), x + w - 3, y + h * 0.3); c.stroke();
  c.fillStyle = '#c9d873'; for (let k = 0; k < 3; k++) { const tx = x + w * (0.2 + k * 0.3); c.beginPath(); c.moveTo(tx - 2, y + h * 0.25); c.lineTo(tx + 1, y); c.lineTo(tx + 3, y + h * 0.3); c.fill(); }
  if (v === 2) drawItem(c, { k: 'berry', el: ELS[seed % ELS.length] }, x + w / 2, y + h / 2 + 2, h * 1.35, 0);
}
GAMES.bounce = {
  name: 'Ember Bounce', kind: 'ember', rule: 'Bounce',
  line: 'Bounce a spark off a leaf to burn the bramble wall, and free the little caught in it.',
  hint: 'Drag the leaf under the spark. Tap to send the spark up. Keep it bouncing to burn the brambles.',
  ends: 'The game ends when all three sparks have fallen past the leaf.',
  text: 'A bramble wall stands at the top. Drag anywhere to move the leaf, and tap to send the spark up from it. The spark burns every bramble it touches and bounces back; where it lands on the leaf decides which way it goes. Gloom fog takes two touches. Some brambles hide a berry, and one is a cage with a little caught in it: burn it to set the little free. A wall burned away brings another, a little quicker, and every bounce quickens the spark a touch. If nothing burns for a while, the leaf aims the spark at the nearest bramble. You have three sparks, and the game ends when the last falls past the leaf. Burn 40 brambles to reach the goal.',
  icon(c, x, y, r) { drawBrambleAt(c, x - r * 0.9, y - r * 0.75, r * 0.85, r * 0.42, 1, 0); drawBrambleAt(c, x + r * 0.05, y - r * 0.75, r * 0.85, r * 0.42, 3, 1); c.fillStyle = '#5aa04a'; c.beginPath(); c.ellipse(x, y + r * 0.72, r * 0.6, r * 0.16, 0, 0, TAU); c.fill(); drawSparkAt(c, x + r * 0.15, y + r * 0.1, r * 0.16); },
  best: s => s + (s === 1 ? ' bramble burned' : ' brambles burned'),
  start(b) { b.s = bounceNew(b.seed); b.go = false; b.done = 0; b.heldT = 0; b.trail = []; b.flash = []; this.layout(b); bonusCount(this.left(b)); },
  layout(b) { const top = b.y + 62, room = b.y + b.h - top - 6, k = Math.min(b.w - 24, room / BOUNCE.h); b.k = k; b.fx = b.x + (b.w - k) / 2; b.fy = top; },
  left(b) { const n = b.s.sparks; return n === 1 ? '1 spark left' : n + ' sparks left'; },
  X(b, u) { return b.fx + u * b.k; }, Y(b, v) { return b.fy + v * b.k; },
  aim(b, pt) { b.s.px = clamp((pt.x - b.fx) / b.k, BOUNCE.pw, 1 - BOUNCE.pw); },
  launch(b) { if (!b.s.held || b.done) return; bounceLaunch(b.s, (RNG(b.seed + b.s.score * 7 + b.s.sparks).f() - 0.5) * 0.7); b.played = true; b.heldT = 0; sfx('pick'); },
  down(b, pt) { b.go = true; if (!b.done) this.aim(b, pt); },
  move(b, pt) { if (!b.done) this.aim(b, pt); },
  up(b, pt, tap) { if (tap) this.launch(b); },
  tick(b, dt) {
    const sp = bonusSpeed(), s = b.s; if (b.done) return;
    if (!b.go && b.t > 1.5) b.go = true;
    if (s.held) { b.heldT += dt * sp; if (b.go && b.heldT > 1.6) this.launch(b); }
    let left = dt * sp; while (left > 0) { const h = Math.min(1 / 60, left); left -= h; for (const e of bounceStep(s, h)) this.event(b, e); if (b.done) return; }
    b.trail.push({ x: s.x, y: s.y }); if (b.trail.length > 7) b.trail.shift();
  },
  event(b, e) {
    const s = b.s, C = BOUNCE.cols;
    if (e.k !== undefined) {
      const x = this.X(b, (e.k % C + 0.5) / C), y = this.Y(b, BOUNCE.top + (Math.floor(e.k / C) + 0.5) * BOUNCE.bh); b.played = true;
      if (!e.burnt) { sfx('hit'); burst(x, y, 6, 270, { v: 70, size: 3 }); return; }
      burst(x, y, 10, 30, { v: 110, size: 3, up: 30 }); sfx('step');
      if (e.v === 2) floatText(x, y, 'A berry!', '#ffd0a0');
      if (e.v === 5) { floatText(x, y, 'Free!', '#ffe58a'); burst(x, y, 16, 330, { kind: 'heart', v: 100, size: 4, life: 1 }); sfx('skill'); bonusHint('A little hops out of the brambles, free. Thank you!'); }
      return;
    }
    if (e.paddle) { sfx('tinkle'); if (e.help) bonusHint(b.l.name + ' puffs at the spark and sends it at a bramble.'); return; }
    if (e.wall) { sfx('win'); bonusHint('The wall is burned away! Here comes another, a little quicker.'); burst(this.X(b, 0.5), this.Y(b, BOUNCE.top + 0.15), 30, 30, { kind: 'star', v: 200, size: 5 }); return; }
    if (e.lost) {
      bonusCount(this.left(b)); sfx('no'); b.trail = [];
      if (e.over) { b.done = T; bonusHint('The last spark has gone out. ' + this.best(s.score) + '.'); }
      else bonusHint('The spark fell past the leaf. ' + (s.sparks === 1 ? 'One spark left.' : s.sparks + ' sparks left.') + ' Tap to send the next.');
    }
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    const s = b.s, B = BOUNCE, C = B.cols, k = b.k, cw = k / C;
    const bg = c.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#2b1420'); bg.addColorStop(1, '#4a2216'); c.fillStyle = bg; c.fillRect(0, 0, VW, VH);
    const rs = RNG(b.seed); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(255,170,90,' + (0.03 + rs.f() * 0.05).toFixed(3) + ')'; c.beginPath(); c.arc(rs.f() * VW, b.y + rs.f() * b.h, 2 + rs.f() * 6, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,200,150,.12)'; c.lineWidth = 2; rrect(c, b.fx - 4, b.fy - 4, k + 8, B.h * k + 8, 14); c.stroke();
    // the sparks left and the goal
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 50, 14); c.fill();
    for (let i = 0; i < B.sparks; i++) { const on = i < s.sparks, x = b.x + 36 + i * 22, y = py + 25; if (on) glow(c, x, y, 16, 30, 100, 60, 0.55); c.fillStyle = on ? '#ffb347' : 'rgba(255,255,255,.18)'; starPath(c, x, y, 8, 3.6, 4, 0.2); c.fill(); }
    const mx = b.x + 112, mw = b.w - 144; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf';
    c.fillText(s.score >= B.goal ? s.score + ' burned. Keep going!' : 'Burn ' + B.goal + ' brambles', mx, py + 16);
    c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, mx, py + 28, mw, 11, 6); c.fill(); c.fillStyle = hsl(24, 90, 60); rrect(c, mx, py + 28, Math.max(11, mw * Math.min(1, s.score / B.goal)), 11, 6); c.fill();
    // the wall
    for (let j = 0; j < B.rows; j++) for (let i = 0; i < C; i++) {
      const v = s.g[j * C + i]; if (!v) continue; const x = b.fx + i * cw + 2, y = this.Y(b, B.top + j * B.bh) + 2, w = cw - 4, h = B.bh * k - 4;
      if (v === 5) { drawBrambleAt(c, x, y, w, h, 1, i + j); const f = { kind: ELS[(b.seed + s.n) % ELS.length] }; drawCreature(c, lookFor(f.kind, b.seed + s.n * 13), x + w / 2, y + h + 1, h * 1.3, T, { mood: 'sad' }); c.strokeStyle = '#8aa03c'; c.lineWidth = 2; for (let q = 0; q < 4; q++) { const lx = x + 3 + q * (w - 6) / 3; c.beginPath(); c.moveTo(lx, y); c.lineTo(lx, y + h); c.stroke(); } }
      else drawBrambleAt(c, x, y, w, h, v, i * 3 + j + s.n);
    }
    // the spark and its trail
    b.trail.forEach((p, i) => glow(c, this.X(b, p.x), this.Y(b, p.y), k * B.r * (1 + i * 0.25), 30, 100, 60, 0.06 + i * 0.03));
    if (s.sparks > 0) drawSparkAt(c, this.X(b, s.x), this.Y(b, s.y), Math.max(4, k * B.r * 0.8));
    // the little, holding the leaf up on its head
    const lx = this.X(b, s.px), ly = this.Y(b, B.py) + 3, lw = B.pw * k;
    const cs = Math.min(40, lw); drawCreature(c, b.f.L, lx, ly + cs * 0.92, cs, T, { mood: s.sparks ? 'happy' : 'sad', look: { x: clamp((s.x - s.px) * 4, -1, 1), y: -0.8 } });
    c.fillStyle = '#5aa04a'; c.beginPath(); c.ellipse(lx, ly, lw, Math.max(6, lw * 0.2), 0, 0, TAU); c.fill(); c.strokeStyle = '#2f6a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx - lw * 0.9, ly); c.lineTo(lx + lw * 0.9, ly); c.stroke();
    if (s.sparks > 0 && s.held) drawSparkAt(c, this.X(b, s.x), this.Y(b, s.y), Math.max(4, k * B.r * 0.8));
    if (s.held && !b.done && s.sparks) { c.fillStyle = 'rgba(239,234,252,.85)'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(b.go ? 'Tap to send the spark' : 'Touch to start', b.fx + k / 2, this.Y(b, B.py - 0.32)); }
    if (b.done && T - b.done > 1.4 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.s.score, f = b.s.freed; return { score: s, goal: BOUNCE.goal, label: this.best(s) + (f ? ', ' + f + (f === 1 ? ' little freed' : ' littles freed') : ''), line: s >= BOUNCE.goal ? b.l.name + ' glows from ear to ear.' : s ? b.l.name + ' loved every crackle.' : 'The brambles wait for next time.' }; }
};
