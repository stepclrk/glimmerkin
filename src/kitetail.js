/* ===== Little game: Kite Tail, a Zephyrmoth's game. Steer a kite to catch ribbons; never cross its tail ===== */
const kiteHue = c => KINDS[c] ? (KINDS[c].hue[0] + KINDS[c].hue[1]) / 2 : 40;
function drawBowAt(c, x, y, r, hue, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = hsl(hue, 85, 60); c.strokeStyle = hsl(hue, 60, 30); c.lineWidth = 1;
  c.beginPath(); c.moveTo(-r, -r * 0.5); c.lineTo(0, 0); c.lineTo(-r, r * 0.5); c.closePath(); c.moveTo(r, -r * 0.5); c.lineTo(0, 0); c.lineTo(r, r * 0.5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = hsl(hue, 70, 40); c.beginPath(); c.arc(0, 0, r * 0.22, 0, TAU); c.fill(); c.restore();
}
function drawKiteAt(c, x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = '#ff9a6b'; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); c.fill();
  c.fillStyle = '#ffc36b'; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r, 0); c.lineTo(0, 0); c.closePath(); c.moveTo(0, r); c.lineTo(-r, 0); c.lineTo(0, 0); c.closePath(); c.fill();
  c.strokeStyle = '#7a3a2a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); c.moveTo(0, -r * 1.3); c.lineTo(0, r); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); c.restore();
}
function drawStormAt(c, x, y, r) {
  c.fillStyle = '#5d6380'; c.beginPath(); c.arc(x - r * 0.4, y + r * 0.1, r * 0.45, 0, TAU); c.arc(x + r * 0.4, y + r * 0.1, r * 0.42, 0, TAU); c.arc(x, y - r * 0.2, r * 0.55, 0, TAU); c.fill();
  c.fillStyle = '#ffe36b'; c.beginPath(); c.moveTo(x - r * 0.05, y + r * 0.3); c.lineTo(x - r * 0.25, y + r * 0.85); c.lineTo(x, y + r * 0.7); c.lineTo(x - r * 0.1, y + r * 1.15); c.lineTo(x + r * 0.25, y + r * 0.5); c.lineTo(x, y + r * 0.6); c.closePath(); c.fill();
}
GAMES.kite = {
  name: 'Kite Tail', kind: 'gale', rule: 'Steer',
  line: 'Steer a kite through the sky to catch ribbons for its tail, without crossing it.',
  hint: 'Swipe to steer the kite. Catch ribbons to grow its tail, and never fly into the tail or a storm cloud.',
  ends: 'The game ends when the kite flies into its own tail or a storm cloud.',
  text: 'The little rides a kite across the sky. Swipe up, down, left or right to steer it; it cannot turn straight back. Each ribbon caught makes the tail one longer, and three of one colour caught one after another make a gust, worth two more. Fly off one edge of the sky and the wind carries you round to the other. A storm cloud comes with every fifth ribbon, and the kite flies a little quicker with each one. Flying into the tail or a cloud brings the kite down, and the game is over. Score 20 to reach the goal.',
  icon(c, x, y, r) { drawKiteAt(c, x + r * 0.2, y - r * 0.2, r * 0.5, -0.3); c.strokeStyle = 'rgba(120,90,60,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r * 0.1, y + r * 0.25); c.quadraticCurveTo(x - r * 0.5, y + r * 0.2, x - r * 0.6, y + r * 0.8); c.stroke(); drawBowAt(c, x - r * 0.35, y + r * 0.35, r * 0.22, 15); drawBowAt(c, x - r * 0.6, y + r * 0.75, r * 0.22, 200); },
  best: s => s === 1 ? 'a score of 1' : 'a score of ' + s,
  start(b) { b.s = kiteNew(b.seed); b.go = false; b.done = 0; b.stepT = 0; b.drag = null; b.flash = 0; this.layout(b); bonusCount(this.left(b)); },
  layout(b) { const top = b.y + 62, C = KITE.cols, R = KITE.rows, cell = Math.min((b.w - 24) / C, (b.y + b.h - top - 6) / R); b.cell = cell; b.sx = b.x + (b.w - cell * C) / 2; b.sy = top; },
  left(b) { const n = b.s.body.length - 1; return 'Tail ' + n; },
  mid(b, x, y) { return { x: b.sx + (x + 0.5) * b.cell, y: b.sy + (y + 0.5) * b.cell }; },
  down(b, pt) { b.go = true; b.drag = { x: pt.x, y: pt.y }; },
  move(b, pt) {
    const d = b.drag; if (!d || b.done) return; const dx = pt.x - d.x, dy = pt.y - d.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; if (kiteTurn(b.s, dir)) { b.played = true; sfx('step'); } b.drag = { x: pt.x, y: pt.y };
  },
  up(b) { b.drag = null; },
  tick(b, dt) {
    const sp = bonusSpeed(), s = b.s; if (b.done) return;
    if (!b.go && b.t > 1.5) b.go = true; if (!b.go) return;
    b.stepT += dt * sp; const secs = kiteStepSecs(s); if (b.stepT < secs) return; b.stepT -= secs;
    const e = kiteStep(s), h = s.body[0], m = this.mid(b, h[0], h[1]);
    if (e.crash) {
      b.done = T; sfx('no'); burst(m.x, m.y, 16, 30, { v: 120, size: 3 });
      bonusHint((e.crash === 'cloud' ? 'A storm cloud caught the kite.' : 'The kite tangled in its own tail.') + ' A score of ' + s.score + '.'); return;
    }
    if (e.caught) {
      b.played = true; bonusCount(this.left(b)); burst(m.x, m.y, 8, kiteHue(e.caught), { kind: 'star', v: 90, size: 3 });
      if (e.gust) { sfx('skill'); b.flash = 1; floatText(m.x, m.y, 'A gust! +3', '#e8fff8'); bonusHint('Three of one colour together make a gust, worth two more.'); } else { sfx('pick'); floatText(m.x, m.y, '+1', '#fff1cf'); }
      if (s.caught % KITE.cloudEvery === 0) bonusHint('A storm cloud drifts in. Steer round it.');
    }
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    const s = b.s, C = KITE.cols, R = KITE.rows, cell = b.cell, W = cell * C, H = cell * R; b.flash = Math.max(0, b.flash - dt * 2);
    const bg = c.createLinearGradient(0, 0, 0, VH); bg.addColorStop(0, '#6fb8e0'); bg.addColorStop(1, '#d4efe2'); c.fillStyle = bg; c.fillRect(0, 0, VW, VH);
    const rs = RNG(b.seed); for (let i = 0; i < 6; i++) { const x = (rs.f() * VW + T * (6 + i * 2)) % (VW + 120) - 60, y = b.sy + rs.f() * H, r = 30 + rs.f() * 26; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.arc(x + r * 0.5, y + r * 0.1, r * 0.38, 0, TAU); c.arc(x - r * 0.5, y + r * 0.12, r * 0.34, 0, TAU); c.fill(); }
    if (b.flash) { c.fillStyle = 'rgba(255,255,255,' + (b.flash * 0.35).toFixed(3) + ')'; c.fillRect(0, 0, VW, VH); }
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; rrect(c, b.sx - 3, b.sy - 3, W + 6, H + 6, 12); c.stroke();
    // the score and the goal
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 50, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf'; c.fillText(s.score >= KITE.goal ? 'Score ' + s.score + '. Keep going!' : 'Score ' + s.score + ' of ' + KITE.goal, b.x + 32, py + 16);
    const mw = b.w - 64; c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + 32, py + 28, mw, 11, 6); c.fill(); c.fillStyle = hsl(168, 70, 55); rrect(c, b.x + 32, py + 28, Math.max(11, mw * Math.min(1, s.score / KITE.goal)), 11, 6); c.fill();
    for (const [x, y] of s.clouds) { const m = this.mid(b, x, y); drawStormAt(c, m.x, m.y - cell * 0.1, cell * 0.5); }
    if (s.ribbon) { const m = this.mid(b, s.ribbon.x, s.ribbon.y), hu = kiteHue(s.ribbon.c); glow(c, m.x, m.y, cell * 0.7, hu, 90, 70, 0.5); drawBowAt(c, m.x, m.y + Math.sin(T * 3) * 2, cell * 0.32, hu, Math.sin(T * 2) * 0.2); }
    // the tail: a string through every bow, short way round where it wraps
    c.strokeStyle = 'rgba(80,60,40,.6)'; c.lineWidth = 1.5; c.beginPath();
    s.body.forEach(([x, y], i) => { const m = this.mid(b, x, y); if (!i) { c.moveTo(m.x, m.y); return; } const [px, py2] = s.body[i - 1]; if (Math.abs(px - x) > 1 || Math.abs(py2 - y) > 1) c.moveTo(m.x, m.y); else c.lineTo(m.x, m.y); }); c.stroke();
    for (let i = s.body.length - 1; i >= 1; i--) { const [x, y] = s.body[i], m = this.mid(b, x, y); drawBowAt(c, m.x, m.y, cell * 0.3, kiteHue(s.cols[i]), Math.sin(T * 3 + i) * 0.3); }
    const [hx, hy] = s.body[0], m = this.mid(b, hx, hy), rot = Math.atan2(s.dir[0], -s.dir[1]) * 0.35;
    drawKiteAt(c, m.x, m.y + cell * 0.12, cell * 0.5, rot); drawCreature(c, b.f.L, m.x, m.y + cell * 0.08, cell * 0.48, T, { mood: b.done ? 'sad' : 'happy', look: { x: s.dir[0], y: s.dir[1] } });
    if (!b.go) { c.fillStyle = 'rgba(40,30,70,.75)'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Swipe to start', b.sx + W / 2, b.sy + H * 0.4); }
    if (b.done && T - b.done > 1.4 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.s; return { score: s.score, goal: KITE.goal, label: this.best(s.score).replace(/^a/, 'A') + ', ' + s.caught + (s.caught === 1 ? ' ribbon' : ' ribbons') + (s.gusts ? ', ' + s.gusts + (s.gusts === 1 ? ' gust' : ' gusts') : ''), line: s.score >= KITE.goal ? b.l.name + ' loops the loop for joy.' : s.score ? b.l.name + ' loved the wind in its wings.' : 'The sky waits for next time.' }; }
};
