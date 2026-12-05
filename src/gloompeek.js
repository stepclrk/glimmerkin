/* ===== Little game: Gloom Peek, a Cinderkit's second game. Tap sleepy glooms as they pop out of the burrows ===== */
GAMES.whack = {
  name: 'Gloom Peek', kind: 'ember', rule: 'Calm',
  line: 'Sleepy glooms pop out of the garden\'s burrows. Tap them to calm them, but don\'t boop the littles.',
  hint: 'Tap a gloom to calm it before it ducks back down. Don\'t boop the littles.',
  ends: 'The game ends early if five glooms slip back down without being calmed.',
  text: 'Glooms pop out of the nine burrows, one after another, and duck back down if nobody taps them. Tap one to calm it, and it floats away smiling. Now and then a little pops up instead: booping it takes two seconds off the clock. It quickens as the minute goes on. Five glooms slipping back down end the game early; otherwise it lasts a minute. Calm 45 to reach the goal.',
  icon(c, x, y, r) { c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(x, y + r * 0.55, r * 0.75, r * 0.24, 0, 0, TAU); c.fill(); drawGloom(c, { g: 2 }, x, y + r * 0.55, r * 1.2, T); },
  best: s => s + (s === 1 ? ' gloom calmed' : ' glooms calmed'),
  start(b) { b.plan = whackPlan(b.seed); b.st = b.plan.map(() => 0); b.clock = 0; b.lost = 0; b.slips = 0; b.score = 0; b.go = false; b.done = 0; b.puffs = []; this.layout(b); bonusCount(this.left(b)); },
  layout(b) {
    const top = b.y + 70, w = Math.min(b.w - 24, 420), h = b.y + b.h - top - 20, cw = w / 3, ch = Math.min(h / 3, cw * 1.25); b.cw = cw; b.ch = ch; b.hx = b.x + (b.w - w) / 2; b.hy = top + Math.max(0, (h - ch * 3) / 2);
  },
  hole(b, h) { const i = h % 3, j = Math.floor(h / 3); return { x: b.hx + (i + 0.5) * b.cw, y: b.hy + (j + 0.78) * b.ch }; },
  left(b) { const s = Math.max(0, Math.ceil(WHACK.secs - b.lost - b.clock)); return '0:' + String(s).padStart(2, '0') + ' left'; },
  /* How far a pop is out of its burrow, 0 to 1. */
  rise(b, p, k) { const a = b.clock - p.t, d = p.t + p.up - b.clock; if (a < 0 || (b.st[k] !== 0 && b.st[k] !== 2)) return 0; if (b.st[k] === 2) return Math.max(0, 1 - (b.clock - p.t - p.up) / 0.15); return Math.min(1, a / 0.12, d / 0.12); },
  down(b, pt) {
    b.go = true; if (b.done) return; const s = Math.min(b.cw * 0.5, b.ch * 0.6);
    let best = -1, bd = 1e9; b.plan.forEach((p, k) => { if (b.st[k] || this.rise(b, p, k) < 0.4) return; const m = this.hole(b, p.h), d = Math.hypot(pt.x - m.x, (pt.y - (m.y - s * 0.5)) * 0.8); if (d < s * 0.95 && d < bd) { bd = d; best = k; } });
    if (best < 0) return; const p = b.plan[best], m = this.hole(b, p.h); b.played = true;
    if (p.who === 'gloom') { b.st[best] = 1; b.score++; b.puffs.push({ x: m.x, y: m.y - s * 0.5, t: 0 }); burst(m.x, m.y - s * 0.5, 10, 50, { kind: 'star', v: 110, size: 3 }); sfx('pick'); return; }
    b.st[best] = 3; b.lost += WHACK.boop; sfx('no'); floatText(m.x, m.y - s, 'Boop! -2 s', '#ffd0a0'); bonusHint('That was a little, not a gloom! It giggles and ducks down. Two seconds off the clock.'); bonusCount(this.left(b));
  },
  tick(b, dt) {
    const sp = bonusSpeed(); b.puffs = b.puffs.filter(p => (p.t += dt * sp) < 1.2); if (b.done) return;
    if (!b.go && b.t > 1.5) b.go = true; if (!b.go) return;
    b.clock += dt * sp; bonusCount(this.left(b));
    b.plan.forEach((p, k) => { if (b.st[k] || b.clock < p.t + p.up) return; if (p.who === 'gloom') { b.st[k] = 2; b.slips++; sfx('step'); } else b.st[k] = 4; });
    if (b.slips >= WHACK.slips) { b.done = T; sfx('no'); bonusHint('Five glooms slipped back down to sleep. ' + this.best(b.score) + '.'); return; }
    if (b.clock >= WHACK.secs - b.lost) { b.done = T; sfx('win'); bonusHint('Time! ' + this.best(b.score) + '.'); }
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    const bg = c.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#2a3a5a'); bg.addColorStop(0.3, '#3a6a3a'); bg.addColorStop(1, '#2a4a24'); c.fillStyle = bg; c.fillRect(0, 0, VW, VH);
    const rs = RNG(b.seed); for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(20,60,20,.3)'; c.fillRect(rs.f() * VW, b.hy + rs.f() * (VH - b.hy), 2, 5); }
    // calmed and slipped, as a meter and five dots
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 54, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf'; c.fillText(b.score >= WHACK.goal ? b.score + ' calmed. Keep going!' : 'Calmed ' + b.score + ' of ' + WHACK.goal, b.x + 32, py + 16);
    const mw = b.w - 150; c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + 32, py + 30, mw, 11, 6); c.fill(); c.fillStyle = hsl(45, 90, 62); rrect(c, b.x + 32, py + 30, Math.max(11, mw * Math.min(1, b.score / WHACK.goal)), 11, 6); c.fill();
    c.fillStyle = '#ffb3a6'; c.font = '800 11px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Slipped', b.x + b.w - 66, py + 15);
    for (let i = 0; i < WHACK.slips; i++) { c.fillStyle = i < b.slips ? '#c070ff' : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(b.x + b.w - 96 + i * 15, py + 35, 5, 0, TAU); c.fill(); }
    const s = Math.min(b.cw * 0.5, b.ch * 0.6);
    for (let h = 0; h < WHACK.holes; h++) {
      const m = this.hole(b, h);
      c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(m.x, m.y + 2, s * 0.68, s * 0.24, 0, 0, TAU); c.fill(); c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(m.x, m.y, s * 0.6, s * 0.19, 0, 0, TAU); c.fill();
      // whoever is up here, clipped to above the rim
      b.plan.forEach((p, k) => {
        if (p.h !== h) return; const u = this.rise(b, p, k); if (u <= 0) return;
        c.save(); c.beginPath(); c.rect(m.x - s * 1.6, m.y - s * 2.6, s * 3.2, s * 2.6); c.ellipse(m.x, m.y, s * 0.6, s * 0.19, 0, 0, Math.PI); c.clip();
        const y = m.y + s * (1 - u) * 1.1;
        if (p.who === 'gloom') drawGloom(c, { g: (p.h + k) % GLOOMS.length }, m.x, y + s * 0.1, s * 1.05, T);
        else { const l = S.littles[(k + b.seed) % Math.max(1, S.littles.length)]; drawCreature(c, l ? lookOf(l) : b.f.L, m.x, y + s * 0.08, s * 0.95, T, { mood: 'happy' }); }
        c.restore();
      });
      c.strokeStyle = '#7a5a34'; c.lineWidth = 4; c.beginPath(); c.ellipse(m.x, m.y + 1, s * 0.62, s * 0.21, 0, 0.05, Math.PI - 0.05); c.stroke();
    }
    for (const p of b.puffs) { const a = 1 - p.t / 1.2, y = p.y - p.t * 60; glow(c, p.x, y, 30, 50, 100, 75, 0.5 * a); c.globalAlpha = a; c.fillStyle = 'rgba(255,240,250,.95)'; c.beginPath(); c.arc(p.x, y, 12, 0, TAU); c.fill(); c.strokeStyle = '#7a5a8a'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, y, 5, 0.2, Math.PI - 0.2); c.stroke(); c.globalAlpha = 1; }
    if (!b.go) { c.fillStyle = 'rgba(239,234,252,.9)'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Touch to start', b.x + b.w / 2, b.hy - 6); }
    if (b.done && T - b.done > 1.4 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.score; return { score: s, goal: WHACK.goal, label: this.best(s), line: s >= WHACK.goal ? b.l.name + ' says every gloom in the garden is sleeping soundly now.' : s ? b.l.name + ' loved every calm little gloom.' : 'The burrows wait for next time.' }; }
};
