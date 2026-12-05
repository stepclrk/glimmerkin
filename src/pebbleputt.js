/* ===== Little game: Pebble Putt, a Pebblit's second game. Mini golf: pull back and let go to roll the pebble home ===== */
GAMES.putt = {
  name: 'Pebble Putt', kind: 'stone', rule: 'Putt',
  line: 'Mini golf over six holes of hedges and ponds. Pull back and let go to roll the pebble into the burrow.',
  hint: 'Pull back anywhere and let go to roll the pebble. Further back is harder.',
  ends: 'The round ends early when two holes are picked up.',
  text: 'Six holes, each a little course of lawn and hedges with a burrow at the end. Pull back anywhere on the course and let go: the pebble rolls the other way, harder the further you pulled. It bounces off hedges and off littles standing on the lawn, and drops into the burrow if it rolls over it gently enough. Rolling into a pond puts it back where the shot began, with a stroke more. A hole scores par and three, less the strokes you took, and a hole in one scores five. A hole not sunk by par and three is picked up and scores nothing; two picked up end the round early. Score 15 to reach the goal.',
  icon(c, x, y, r) { c.fillStyle = '#6cb04a'; c.beginPath(); c.ellipse(x, y + r * 0.3, r * 0.9, r * 0.5, 0, 0, TAU); c.fill(); c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(x + r * 0.35, y + r * 0.35, r * 0.18, r * 0.1, 0, 0, TAU); c.fill(); c.strokeStyle = '#eee'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r * 0.35, y + r * 0.35); c.lineTo(x + r * 0.35, y - r * 0.6); c.stroke(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(x + r * 0.35, y - r * 0.6); c.lineTo(x + r * 0.75, y - r * 0.48); c.lineTo(x + r * 0.35, y - r * 0.36); c.fill(); drawPebbleAt(c, x - r * 0.4, y + r * 0.3, r * 0.2, 262, 1); },
  best: s => s + (s === 1 ? ' point' : ' points'),
  start(b) { b.n = 0; b.score = 0; b.ups = 0; b.cards = []; b.done = 0; b.aim = null; b.roll = null; b.wait = 0; this.hole(b); this.layout(b); },
  hole(b) { const h = puttHole(b.seed, b.n); b.course = h; b.at = { x: h.tee[0], y: h.tee[1] }; b.strokes = 0; b.sunk = false; bonusCount(this.left(b)); },
  layout(b) { const top = b.y + 62, cell = Math.min((b.w - 24) / PUTT.cols, (b.y + b.h - top - 8) / PUTT.rows); b.cell = cell; b.cx = b.x + (b.w - cell * PUTT.cols) / 2; b.cy = top; },
  left(b) { return 'Hole ' + (b.n + 1) + ' of ' + PUTT.holes; },
  X(b, u) { return b.cx + u * b.cell; }, Y(b, v) { return b.cy + v * b.cell; },
  down(b, pt) { if (b.done || b.roll || b.wait) return; b.aim = { x: pt.x, y: pt.y, dx: 0, dy: 0 }; },
  move(b, pt) { if (b.aim) { b.aim.dx = b.aim.x - pt.x; b.aim.dy = b.aim.y - pt.y; } },
  up(b) {
    const a = b.aim; b.aim = null; if (!a || b.done || b.roll || b.wait) return; const len = Math.hypot(a.dx, a.dy); if (len < 12) return;
    const p = Math.min(1, len / (b.cell * 3.5)), ang = Math.atan2(a.dy, a.dx);
    b.roll = { x: b.at.x, y: b.at.y, vx: Math.cos(ang) * p * PUTT.most, vy: Math.sin(ang) * p * PUTT.most, from: { x: b.at.x, y: b.at.y } }; b.strokes++; b.played = true; sfx('hit');
  },
  tick(b, dt) {
    const sp = bonusSpeed(); if (b.done) return;
    if (b.wait) { b.wait = Math.max(0, b.wait - dt * sp); if (!b.wait) this.nextHole(b); return; }
    if (!b.roll) { this.pickUp(b); return; }
    for (let n = Math.round(dt * sp / PUTT.dt); n > 0; n--) {
      const s = b.roll, e = puttStep(b.course, s); if (s.hit) { sfx('tinkle'); s.hit = null; }
      if (!e) continue;
      if (e === 'cup') { b.roll = null; b.sunk = true; const pts = puttPoints(b.course.par, b.strokes, false), m = { x: this.X(b, b.course.cup[0]), y: this.Y(b, b.course.cup[1]) }; b.score += pts; b.cards.push(pts); burst(m.x, m.y, 20, 50, { kind: 'star', v: 140, size: 4 }); sfx('win'); floatText(m.x, m.y - 10, (b.strokes === 1 ? 'A hole in one! ' : '') + '+' + pts, '#ffe58a'); bonusHint(this.said(b)); b.wait = 1.4; return; }
      if (e === 'pond') { b.strokes++; b.at = { x: s.from.x, y: s.from.y }; b.roll = null; sfx('no'); const m = { x: this.X(b, s.x), y: this.Y(b, s.y) }; burst(m.x, m.y, 12, 200, { v: 90, size: 3 }); floatText(m.x, m.y, 'Splash! +1 stroke', '#cdf3ff'); bonusHint('Into the pond! The pebble goes back where the shot began, with a stroke more.'); break; }
      b.at = { x: s.x, y: s.y }; b.roll = null; break;
    }
    this.pickUp(b);
  },
  /* Par and three strokes and not sunk: the little picks the pebble up. */
  pickUp(b) { if (!b.roll && !b.sunk && !b.wait && !b.done && b.strokes >= b.course.par + PUTT.over) { b.ups++; b.cards.push(0); sfx('no'); bonusHint(b.l.name + ' picks up the pebble. ' + (b.ups >= PUTT.pickups ? 'That is two holes picked up.' : 'On to the next hole.')); b.wait = 1.4; } },
  said(b) { const d = b.strokes - b.course.par; return b.strokes === 1 ? 'A hole in one!' : d < 0 ? 'Under par!' : d === 0 ? 'Par. Nicely done.' : d === 1 ? 'One over par.' : d + ' over par.'; },
  nextHole(b) { if (b.ups >= PUTT.pickups || b.n + 1 >= PUTT.holes) { b.done = T; return; } b.n++; this.hole(b); sfx('gate'); bonusHint('Hole ' + (b.n + 1) + ', par ' + b.course.par + '.'); },
  draw(b, c, dt) {
    this.tick(b, dt);
    const h = b.course, cell = b.cell, C = PUTT.cols, R = PUTT.rows;
    c.fillStyle = '#3f7a2e'; c.fillRect(0, 0, VW, VH);
    const rs = RNG(b.seed + b.n); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(20,60,15,.3)'; c.fillRect(rs.f() * VW, b.cy + rs.f() * R * cell, 2, 5); }
    // the hole's card
    const py = b.y + 4; c.fillStyle = 'rgba(20,12,44,.55)'; rrect(c, b.x + 16, py, b.w - 32, 50, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf';
    c.fillText('Par ' + h.par + ' · Strokes ' + b.strokes, b.x + 32, py + 16); c.fillStyle = '#ffe58a'; c.textAlign = 'right'; c.fillText(b.score + (b.score === 1 ? ' point' : ' points') + ' of ' + PUTT.goal, b.x + b.w - 32, py + 16);
    for (let i = 0; i < PUTT.holes; i++) { const x = b.x + 36 + i * 26, v = b.cards[i]; c.fillStyle = v === undefined ? 'rgba(255,255,255,.14)' : v ? hsl(110, 60, 50) : 'rgba(255,120,120,.6)'; c.beginPath(); c.arc(x, py + 35, 8, 0, TAU); c.fill(); if (v !== undefined) { c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 10px Nunito, system-ui, sans-serif'; c.fillText(String(v), x, py + 35.5); } }
    // the course
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const v = h.t[j * C + i], x = b.cx + i * cell, y = b.cy + j * cell;
      if (v === '#') { c.fillStyle = '#2c5a22'; c.fillRect(x, y, cell + 0.5, cell + 0.5); c.fillStyle = 'rgba(80,140,60,.5)'; c.beginPath(); c.arc(x + cell * 0.3, y + cell * 0.35, cell * 0.22, 0, TAU); c.arc(x + cell * 0.7, y + cell * 0.6, cell * 0.25, 0, TAU); c.fill(); if ((i * 7 + j * 3 + b.n) % 9 === 0) drawFlower(c, FLOWER_IDS[(i + j) % FLOWER_IDS.length], x + cell / 2, y + cell * 0.8, cell * 0.6, T, 3); continue; }
      c.fillStyle = (i + j) % 2 ? '#6cb04a' : '#66a846'; c.fillRect(x, y, cell + 0.5, cell + 0.5);
      if (v === '~') { c.fillStyle = '#4aa0c8'; c.beginPath(); c.ellipse(x + cell / 2, y + cell / 2, cell * 0.48, cell * 0.42, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + cell / 2, y + cell / 2, cell * 0.3 + Math.sin(T * 2) * 2, cell * 0.22, 0, 0, TAU); c.stroke(); }
    }
    const hx = this.X(b, h.cup[0]), hy = this.Y(b, h.cup[1]); c.fillStyle = '#1a120c'; c.beginPath(); c.ellipse(hx, hy, cell * PUTT.cup * 1.1, cell * PUTT.cup * 0.7, 0, 0, TAU); c.fill();
    c.strokeStyle = '#eee'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx, hy - cell * 1.1); c.stroke(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(hx, hy - cell * 1.1); c.lineTo(hx + cell * 0.5, hy - cell * 0.95); c.lineTo(hx, hy - cell * 0.8); c.fill();
    h.bumps.forEach((q, i) => { const l = S.littles[(i + b.n) % Math.max(1, S.littles.length)]; drawCreature(c, l ? lookOf(l) : b.f.L, this.X(b, q.x), this.Y(b, q.y + PUTT.bump * 0.8), cell * PUTT.bump * 2.1, T, { mood: 'happy' }); });
    // the pebble, the pull and the little watching from the tee
    const ball = b.roll || b.at, bx = this.X(b, ball.x), by = this.Y(b, ball.y);
    if (b.aim && !b.roll) { const len = Math.hypot(b.aim.dx, b.aim.dy), p = Math.min(1, len / (cell * 3.5)), ang = Math.atan2(b.aim.dy, b.aim.dx), reach = p * p * PUTT.most * PUTT.most / (2 * PUTT.drag) * cell * 0.5;
      c.setLineDash([3, 7]); c.strokeStyle = 'rgba(255,255,230,.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(ang) * reach, by + Math.sin(ang) * reach); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + b.w - 120, py + 30, 88, 10, 5); c.fill(); c.fillStyle = hsl(30 - p * 30, 90, 60); rrect(c, b.x + b.w - 120, py + 30, Math.max(10, 88 * p), 10, 5); c.fill(); }
    if (!b.sunk) drawPebbleAt(c, bx, by, Math.max(5, cell * PUTT.r * 1.2), 262, 1);
    if (!b.roll && !b.aim && !b.wait && !b.done && b.strokes === 0) { c.fillStyle = 'rgba(255,255,240,.9)'; c.font = '800 12px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Pull back and let go', bx, by + cell * 0.9); }
    if (b.done && T - b.done > 0.6 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.score; return { score: s, goal: PUTT.goal, label: this.best(s) + ' over ' + b.cards.length + (b.cards.length === 1 ? ' hole' : ' holes'), line: s >= PUTT.goal ? b.l.name + ' rolls about laughing, round as a pebble.' : s ? b.l.name + ' loved every roll.' : 'The course waits for next time.' }; }
};
