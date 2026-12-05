/* ===== Little game: Brook Hop, a Puddlefin's second game. Hop across the brook on logs and lily pads to the burrows ===== */
function drawHopLog(c, x, y, w, h) {
  c.fillStyle = '#7a5232'; rrect(c, x, y - h * 0.3, w, h * 0.6, h * 0.3); c.fill();
  c.strokeStyle = '#5a3a22'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + h * 0.4, y - h * 0.08); c.lineTo(x + w - h * 0.4, y - h * 0.08); c.moveTo(x + h * 0.6, y + h * 0.1); c.lineTo(x + w - h * 0.7, y + h * 0.1); c.stroke();
  c.fillStyle = '#a07450'; c.beginPath(); c.ellipse(x + w - h * 0.18, y, h * 0.12, h * 0.26, 0, 0, TAU); c.fill();
}
function drawHopPad(c, x, y, r, frog, dip) {
  c.globalAlpha = 1 - dip * 0.7; c.fillStyle = '#5fbf5a'; c.beginPath(); c.arc(x, y, r * (1 - dip * 0.3), 0.3, TAU - 0.1); c.lineTo(x, y); c.fill(); c.globalAlpha = 1;
  if (!frog) return;
  c.fillStyle = '#7ad04a'; c.beginPath(); c.ellipse(x, y - r * 0.05, r * 0.42, r * 0.3, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.17, y - r * 0.32, r * 0.13, 0, TAU); c.arc(x + r * 0.17, y - r * 0.32, r * 0.13, 0, TAU); c.fill();
  c.fillStyle = '#000'; c.beginPath(); c.arc(x - r * 0.17, y - r * 0.32, r * 0.06, 0, TAU); c.arc(x + r * 0.17, y - r * 0.32, r * 0.06, 0, TAU); c.fill();
}
GAMES.hop = {
  name: 'Brook Hop', kind: 'tide', rule: 'Hop',
  line: 'Hop across the brook on drifting logs and lily pads, and bring the littles home to the burrows.',
  hint: 'Swipe up, down, left or right to hop, or tap to hop forward. Ride the logs and lily pads to a burrow.',
  ends: 'The game ends when both crossings are done, or after three splashes.',
  text: 'The little starts on the near bank. Swipe to hop one step up, down, left or right, or tap to hop forward. Logs and lily pads drift along the brook and carry the little with them; a step into open water is a splash. A hop that lands close to one steps onto it. The bank at each side holds the little back, though the log can slide away from under it. Halfway over there is a grassy bank to rest on. Hop up from the last lane into an empty burrow on the far bank to bring one little home. With all four burrows full, the second crossing begins: a little faster, some lily pads dip under now and then (with a ripple first, and never one with a frog), and a gloom rides one of the logs, so don\'t land on its end. Fill the burrows on both crossings to finish; three splashes end the game early. Bring 8 home to reach the goal.',
  icon(c, x, y, r) { c.fillStyle = '#3d8fb8'; rrect(c, x - r, y - r * 0.4, r * 2, r * 0.9, r * 0.3); c.fill(); drawHopLog(c, x - r * 0.9, y + r * 0.05, r * 1.1, r * 0.6); drawHopPad(c, x + r * 0.55, y + r * 0.05, r * 0.3, true, 0); },
  best: s => s + (s === 1 ? ' little home' : ' littles home'),
  start(b) { b.s = hopNew(b.seed); b.go = false; b.done = 0; b.drag = null; b.hopT = 1; b.splash = null; this.layout(b); bonusCount(this.left(b)); },
  layout(b) { const top = b.y + 62, C = HOP.cols, R = HOP.rows, cell = Math.min((b.w - 16) / C, (b.y + b.h - top - 8) / R); b.cell = cell; b.sx = b.x + (b.w - cell * C) / 2; b.sy = top; },
  left(b) { return 'Crossing ' + Math.min(HOP.crossings, b.s.cross + 1) + ' of ' + HOP.crossings; },
  X(b, x) { return b.sx + x * b.cell; },
  Y(b, row) { return b.sy + (row + 0.5) * b.cell; },
  hop(b, dx, dy) {
    const s = b.s; if (b.done || s.over) return; b.go = true;
    const was = { x: this.X(b, s.x), y: this.Y(b, s.row) }, e = hopMove(s, dx, dy); if (!e || e.blocked) return;
    b.played = true; b.hopT = 0; b.from = was;
    if (e.home !== undefined) {
      const m = { x: this.X(b, HOP.homes[e.home] + 0.5), y: this.Y(b, 0) }; b.hopT = 1; sfx('pick'); floatText(m.x, m.y - b.cell * 0.4, '+1', '#fff1cf'); burst(m.x, m.y, 10, 190, { kind: 'heart', v: 90, size: 3 });
      if (e.won) { b.done = T; sfx('win'); bonusHint('Both crossings done! Every little is home.'); }
      else if (e.crossed) { sfx('skill'); bonusHint('All four burrows are full! The second crossing drifts faster, some lily pads dip, and a gloom rides one of the logs.'); bonusCount(this.left(b)); }
      else bonusHint(s.home === 1 ? 'Home! Now bring the next one over.' : 'Home! ' + s.home + ' littles home.');
      return;
    }
    if (e.splash) return this.splashed(b, e, was);
    sfx('step');
  },
  splashed(b, e, at) {
    const s = b.s; b.splash = { x: at.x, y: at.y, t: T }; b.hopT = 1; burst(at.x, at.y, 14, 200, { v: 100, size: 3 }); sfx('no');
    const why = e.splash === 'gloom' ? 'The gloom on the log grumbled and bumped you in.' : e.splash === 'dip' ? 'The lily pad dipped under.' : 'Splash! Into the brook.';
    if (e.over) { b.done = T; bonusHint(why + ' That was the third splash. ' + this.best(s.home) + '.'); return; }
    const n = HOP.splashes - s.splashes; bonusHint(why + ' Back to the near bank. ' + (n === 1 ? 'One splash left.' : n + ' splashes left.'));
  },
  down(b, pt) { b.drag = { x: pt.x, y: pt.y, moved: false }; },
  move(b, pt) {
    const d = b.drag; if (!d || d.moved || b.done) return; const dx = pt.x - d.x, dy = pt.y - d.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    d.moved = true; if (Math.abs(dx) > Math.abs(dy)) this.hop(b, Math.sign(dx), 0); else this.hop(b, 0, Math.sign(dy));
  },
  up(b, pt, tap) { const d = b.drag; b.drag = null; if (d && !d.moved && tap) this.hop(b, 0, -1); },
  tick(b, dt) {
    const sp = bonusSpeed(), s = b.s; b.hopT = Math.min(1, b.hopT + dt * sp * 6); if (b.done) return;
    if (!b.go && b.t > 1.5) b.go = true; if (!b.go) return;
    const at = { x: this.X(b, s.x), y: this.Y(b, s.row) }, e = hopTick(s, dt * sp);
    if (e && e.splash) this.splashed(b, e, at);
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    const s = b.s, C = HOP.cols, R = HOP.rows, cell = b.cell, W = cell * C, sx = b.sx;
    c.fillStyle = '#2e5a3a'; c.fillRect(0, 0, VW, VH);
    for (let row = 0; row < R; row++) {
      const y = b.sy + row * cell, lane = s.lanes[row];
      c.fillStyle = row === 0 ? '#3f7a34' : !lane ? '#5a8a3a' : row % 2 ? '#3d8fb8' : '#3483ad'; c.fillRect(sx, y, W, cell + 1);
      if (lane) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const x = sx + ((k * 2.1 + row * 0.7 + lane.dir * s.t * lane.speed * 0.6) % C + C) % C * cell; c.beginPath(); c.moveTo(x, y + cell * 0.55); c.quadraticCurveTo(x + cell * 0.2, y + cell * 0.42, x + cell * 0.4, y + cell * 0.55); c.stroke(); } }
      else if (row) { c.fillStyle = 'rgba(30,70,20,.35)'; const rs = RNG(row * 13 + b.seed); for (let k = 0; k < 18; k++) c.fillRect(sx + rs.f() * W, y + rs.f() * cell, 2, 5); }
    }
    // the burrows along the far bank, each with a little once it is home
    HOP.homes.forEach((col, i) => { const x = this.X(b, col + 0.5), y = this.Y(b, 0) + cell * 0.1; c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(x, y, cell * 0.42, cell * 0.22, 0, 0, TAU); c.fill(); if (s.homes[i]) drawCreature(c, b.f.L, x, y + cell * 0.05, cell * 0.62, T + i, { mood: 'happy' }); });
    // logs and lily pads, clipped to the brook
    c.save(); c.beginPath(); c.rect(sx, b.sy, W, cell * R); c.clip();
    for (const row in s.lanes) {
      const lane = s.lanes[row], y = this.Y(b, +row);
      lane.plats.forEach((p, k) => {
        const a = hopLeft(lane, p, s.t); if (a > C + 0.5 || a + p.len < -0.5) return; const x = this.X(b, a);
        if (p.kind === 'log') drawHopLog(c, x, y, p.len * cell, cell);
        else { const sunk = hopSunk(p, s.t), warn = hopSunk(p, s.t, true); for (let j = 0; j < p.len; j++) { const px = x + (j + 0.5) * cell; if (warn && !sunk) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, y, cell * (0.4 + (T * 2 % 1) * 0.15), 0, TAU); c.stroke(); } if (!sunk) drawHopPad(c, px, y, cell * 0.42, p.kind === 'frog' && j === (p.len >> 1), warn ? 0.3 : 0); } }
        if (lane.gloom === k) drawGloom(c, { g: (b.seed + s.cross) % GLOOMS.length }, x + cell * 0.5, y + cell * 0.12, cell * 0.8, T);
      });
    }
    c.restore();
    // the little, mid-hop or riding
    const tx = this.X(b, s.x), ty = this.Y(b, s.row), u = b.hopT, f = b.from || { x: tx, y: ty };
    const hx = u < 1 ? f.x + (tx - f.x) * u : tx, hy = (u < 1 ? f.y + (ty - f.y) * u : ty) - Math.sin(u * Math.PI) * cell * 0.35;
    if (!s.over) drawCreature(c, b.f.L, hx, hy + cell * 0.05, cell * 0.66, T, { mood: 'happy', look: { x: 0, y: -1 } });
    if (b.splash && T - b.splash.t < 0.8) { const a = 1 - (T - b.splash.t) / 0.8; c.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(b.splash.x, b.splash.y, cell * (0.6 - a * 0.3), cell * (0.25 - a * 0.1), 0, 0, TAU); c.stroke(); }
    // littles home and splashes left
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 50, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf'; c.fillText(s.home >= HOP.goal ? s.home + ' home. Keep going!' : 'Home ' + s.home + ' of ' + HOP.goal, b.x + 32, py + 16);
    const mw = b.w - 140; c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + 32, py + 28, mw, 11, 6); c.fill(); c.fillStyle = hsl(195, 80, 60); rrect(c, b.x + 32, py + 28, Math.max(11, mw * Math.min(1, s.home / HOP.goal)), 11, 6); c.fill();
    for (let i = 0; i < HOP.splashes; i++) { const on = i < HOP.splashes - s.splashes, x = b.x + b.w - 84 + i * 20, y = py + 25; c.fillStyle = on ? '#7fd4ff' : 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x, y - 8); c.quadraticCurveTo(x + 7, y + 1, x, y + 7); c.quadraticCurveTo(x - 7, y + 1, x, y - 8); c.fill(); }
    if (!b.go) { c.fillStyle = 'rgba(239,234,252,.95)'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Swipe or tap to hop', sx + W / 2, this.Y(b, R - 1) + cell * 0.7); }
    if (b.done && T - b.done > 1.4 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.s, n = s.home; return { score: n, goal: HOP.goal, label: this.best(n) + (s.cross ? ', ' + s.cross + (s.cross === 1 ? ' crossing' : ' crossings') + ' done' : ''), line: n >= HOP.goal ? b.l.name + ' splashes about in the shallows, delighted.' : n ? b.l.name + ' loved every hop.' : 'The brook waits for next time.' }; }
};
