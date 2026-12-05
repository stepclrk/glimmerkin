/* ===== Little game: What the Wind Moved, a Zephyrmoth's second game. Spot the five things a gust changed in the nest ===== */
const WIND_HUE = [0, 35, 55, 120, 200, 285], WIND_BERRY = ['ember', 'glow', 'bloom', 'gale', 'tide', 'stone'], WIND_FLOWER = ['ember', 'glow', 'gale', 'tide', 'stone', 'bloom'];
/* One thing in a picture, at picture coordinates (k is the picture's width in pixels). Everything is drawn still, so
   the two pictures differ only where the wind changed them. */
function drawWindThing(c, o, k, who) {
  const x = o.x * k, y = o.y * k, s = o.s * k, h = WIND_HUE[o.c || 0];
  if (o.k === 'who') { const L = who[o.i]; if (L) drawCreature(c, L, x, y, s, 0, { still: true, mood: o.mood === 'sleep' ? 'sleep' : 'happy' }); return; }
  if (o.k === 'berry') { drawItem(c, { k: 'berry', el: WIND_BERRY[o.c] }, x, y, s * 1.6, 0); return; }
  if (o.k === 'egg') { drawItem(c, { k: 'egg', hue: h }, x, y, s * 1.3, 0); return; }
  if (o.k === 'flower') { drawFlower(c, WIND_FLOWER[o.c], x, y + s * 0.4, s * 1.1, 0, 3); return; }
  if (o.k === 'lantern') { c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - s * 0.5); c.stroke(); drawLanternAt(c, x, y, s * 0.42, h, true); return; }
  if (o.k === 'star') { glow(c, x, y, s * 0.7, h, 100, 70, 0.5); c.fillStyle = hsl(h, 95, 72); starPath(c, x, y, s * 0.42, s * 0.18, 5, 0); c.fill(); return; }
  if (o.k === 'leaf') {
    c.save(); c.translate(x, y); c.rotate(0.5 + o.x * 3); c.fillStyle = hsl(h, 70, 50); c.beginPath(); c.ellipse(0, 0, s * 0.45, s * 0.22, 0, 0, TAU); c.fill();
    c.strokeStyle = hsl(h, 60, 30); c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.45, 0); c.lineTo(s * 0.4, 0); c.stroke(); c.restore(); return;
  }
  if (o.k === 'shroom') {
    c.fillStyle = '#f2e6d0'; rrect(c, x - s * 0.1, y - s * 0.1, s * 0.2, s * 0.38, s * 0.06); c.fill();
    c.fillStyle = hsl(h, 70, 52); c.beginPath(); c.ellipse(x, y - s * 0.1, s * 0.36, s * 0.24, 0, Math.PI, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; for (const [a, b2] of [[-0.18, -0.2], [0.05, -0.27], [0.2, -0.16]]) { c.beginPath(); c.arc(x + a * s, y + b2 * s, s * 0.045, 0, TAU); c.fill(); } return;
  }
  if (o.k === 'pebble') { c.fillStyle = hsl(h, 30, 62); c.strokeStyle = hsl(h, 25, 32); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, s * 0.34, s * 0.24, 0.2, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - s * 0.1, y - s * 0.08, s * 0.1, s * 0.05, 0.2, 0, TAU); c.fill(); }
}
GAMES.diff = {
  name: 'What the Wind Moved', kind: 'gale', rule: 'Spot',
  line: 'A gust blows through the nest and changes five things. Spot them before the time is up.',
  hint: 'A gust blew through the nest. Tap the five things that changed, on either picture.',
  ends: 'The game ends when all three gusts are spotted, or when the time runs out.',
  text: 'Two pictures of your nest, with your Glimmerkin and your littles: before, and after a gust blew through. Five things changed: something gone, something blown in, something a new colour, something grown bigger, or someone dozing off. Tap a change on either picture to ring it. A wrong tap takes three seconds off the clock. Find all five and the next gust comes, with twenty seconds more; spot all three gusts to finish. You have a minute to start. Find 10 to reach the goal.',
  icon(c, x, y, r) {
    for (const [dx, a] of [[-0.45, 1], [0.45, 0.85]]) { c.fillStyle = 'rgba(120,180,230,' + a + ')'; rrect(c, x + dx * r - r * 0.4, y - r * 0.5, r * 0.8, r, r * 0.15); c.fill(); }
    c.fillStyle = hsl(0, 70, 55); c.beginPath(); c.arc(x - r * 0.45, y + r * 0.1, r * 0.16, 0, TAU); c.fill(); c.fillStyle = hsl(200, 70, 55); c.beginPath(); c.arc(x + r * 0.45, y + r * 0.1, r * 0.16, 0, TAU); c.fill();
    c.strokeStyle = '#9fe89a'; c.lineWidth = 2; c.beginPath(); c.arc(x + r * 0.45, y + r * 0.1, r * 0.3, 0, TAU); c.stroke();
  },
  best: s => s + (s === 1 ? ' change spotted' : ' changes spotted'),
  start(b) {
    const others = S.littles.filter(l => l !== b.l), r = RNG(b.seed + 3); for (let i = others.length - 1; i > 0; i--) { const j = r.int(0, i); [others[i], others[j]] = [others[j], others[i]]; }
    b.who = [S.pet ? petLook(S.pet) : b.f.L, b.f.L, ...others.slice(0, 2).map(lookOf)];
    b.n = 0; b.score = 0; b.clock = 0; b.lost = 0; b.extra = 0; b.go = false; b.done = 0; b.next = 0; b.marks = []; this.picture(b); this.layout(b); bonusCount(this.left(b));
  },
  picture(b) { b.before = windScene(b.seed, b.n, b.who.length); const d = windChanges(b.seed, b.n, b.before); b.after = d.after; b.changes = d.changes; b.found = d.changes.map(() => false); b.marks = []; },
  layout(b) {
    const top = b.y + 66, gap = 26, room = b.y + b.h - top - gap - 8, k = Math.min(b.w - 24, room / (2 * WIND.tall));
    b.k = k; b.px = b.x + (b.w - k) / 2; b.py = [top, top + k * WIND.tall + gap];
  },
  left(b) { const s = Math.max(0, Math.ceil(WIND.secs + b.extra - b.lost - b.clock)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' left'; },
  down(b, pt) {
    b.go = true; if (b.done || b.next) return;
    const k = b.k, nx = (pt.x - b.px) / k; let ny = -1; for (const py of b.py) if (pt.y >= py && pt.y <= py + k * WIND.tall) ny = (pt.y - py) / k;
    if (ny < 0 || nx < 0 || nx > 1) return; b.played = true;
    const i = windHit(b.changes, b.found, nx, ny);
    if (i >= 0) {
      b.found[i] = true; b.score++; sfx('pick'); const ch = b.changes[i]; for (const py of b.py) burst(b.px + ch.x * k, py + ch.y * k, 8, 120, { kind: 'star', v: 80, size: 3 });
      bonusCount(this.left(b));
      if (b.found.every(Boolean) && b.n + 1 >= WIND.gusts) { b.done = T; sfx('win'); bonusHint('All three gusts spotted! ' + this.best(b.score).replace(/^\w/, m => m.toUpperCase()) + '.'); }
      else if (b.found.every(Boolean)) { b.extra += WIND.more; b.next = T; sfx('skill'); bonusHint('All five! The next gust is coming, with twenty seconds more.'); }
      else { const n = b.found.filter(Boolean).length; bonusHint(n + ' of 5 found in this picture.'); }
      return;
    }
    if (windFound(b.changes, b.found, nx, ny)) return;
    b.lost += WIND.wrong; sfx('no'); b.marks.push({ x: nx, y: ny, t: T }); floatText(pt.x, pt.y - 10, '-3 s', '#ffd0a0'); bonusHint('Nothing changed there. Three seconds off the clock.'); bonusCount(this.left(b));
  },
  tick(b, dt) {
    const sp = bonusSpeed(); if (b.done) return;
    if (!b.go && b.t > 1.5) b.go = true; if (!b.go) return;
    if (b.next) { if (T - b.next > 0.9 / sp) { b.next = 0; b.n++; this.picture(b); bonusCount(this.left(b)); } return; }
    b.clock += dt * sp; bonusCount(this.left(b));
    if (b.clock >= WIND.secs + b.extra - b.lost) { b.done = T; sfx('win'); bonusHint('Time! ' + this.best(b.score) + '.'); }
  },
  drawPicture(b, c, py, list, label) {
    const k = b.k, h = k * WIND.tall, px = b.px;
    c.save(); rrect(c, px, py, k, h, 12); c.clip(); c.translate(px, py);
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3a2c6a'); sky.addColorStop(0.55, '#a07ab8'); sky.addColorStop(0.58, '#5a8a4a'); sky.addColorStop(1, '#3f6a34'); c.fillStyle = sky; c.fillRect(0, 0, k, h);
    c.fillStyle = 'rgba(30,60,20,.35)'; const rs = RNG(b.seed + b.n); for (let i = 0; i < 40; i++) c.fillRect(rs.f() * k, WIND.ground * k + rs.f() * (h - WIND.ground * k), 2, 5);
    c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(k * 0.5, h * 0.86, k * 0.44, h * 0.09, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(k * 0.5, h * 0.86, k * (0.44 - i * 0.05), h * (0.09 - i * 0.01), 0, 0, Math.PI); c.stroke(); }
    for (const o of list.slice().sort((a, b2) => (a.k === 'lantern' ? -1 : 0) - (b2.k === 'lantern' ? -1 : 0) || a.y - b2.y)) drawWindThing(c, o, k, b.who);
    c.restore();
    c.strokeStyle = 'rgba(255,240,210,.35)'; c.lineWidth = 2; rrect(c, px, py, k, h, 12); c.stroke();
    c.font = '800 12px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(20,12,44,.6)'; const tw = c.measureText(label).width; rrect(c, px + 8, py + 6, tw + 16, 20, 10); c.fill(); c.fillStyle = '#fff1cf'; c.fillText(label, px + 16, py + 16);
    // rings round what was found, and a cross where a wrong tap fell
    b.changes.forEach((ch, i) => { if (!b.found[i]) return; c.strokeStyle = '#9fe89a'; c.lineWidth = 3; c.beginPath(); c.arc(px + ch.x * k, py + ch.y * k, WIND.hit * k * 0.75, 0, TAU); c.stroke(); });
    for (const m of b.marks) { const a = 1 - (T - m.t) / 0.8; if (a <= 0) continue; const x = px + m.x * k, y = py + m.y * k; c.strokeStyle = 'rgba(255,120,110,' + a.toFixed(3) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke(); }
  },
  draw(b, c, dt) {
    this.tick(b, dt);
    c.fillStyle = '#1b1430'; c.fillRect(0, 0, VW, VH);
    const py = b.y + 4; c.fillStyle = 'rgba(255,255,255,.08)'; rrect(c, b.x + 16, py, b.w - 32, 54, 14); c.fill();
    c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff1cf'; c.fillText(b.score >= WIND.goal ? 'Spotted ' + b.score + '. Keep going!' : 'Spotted ' + b.score + ' of ' + WIND.goal, b.x + 32, py + 16);
    const mw = b.w - 150; c.fillStyle = 'rgba(255,255,255,.14)'; rrect(c, b.x + 32, py + 30, mw, 11, 6); c.fill(); c.fillStyle = hsl(168, 70, 55); rrect(c, b.x + 32, py + 30, Math.max(11, mw * Math.min(1, b.score / WIND.goal)), 11, 6); c.fill();
    c.fillStyle = '#bfe8ff'; c.font = '800 11px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Gust ' + (b.n + 1) + ' of ' + WIND.gusts, b.x + b.w - 66, py + 15);
    const got = b.found.filter(Boolean).length; for (let i = 0; i < WIND.changes; i++) { c.fillStyle = i < got ? '#9fe89a' : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(b.x + b.w - 96 + i * 15, py + 35, 5, 0, TAU); c.fill(); }
    this.drawPicture(b, c, b.py[0], b.before, 'Before');
    this.drawPicture(b, c, b.py[1], b.after, 'After the gust');
    if (!b.go) { c.fillStyle = 'rgba(239,234,252,.9)'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Tap what changed', b.x + b.w / 2, b.py[1] - 13); }
    if (b.done && T - b.done > 1.4 / bonusSpeed()) bonusEnd(false);
  },
  end(b) { const s = b.score; return { score: s, goal: WIND.goal, label: this.best(s).replace(/^\w/, m => m.toUpperCase()), line: s >= WIND.goal ? b.l.name + ' says the nest has never looked so tidy.' : s ? b.l.name + ' loved every gust.' : 'The wind waits for next time.' }; }
};
