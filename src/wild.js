/* ===== Wild worlds (section 4.4.18): a world bigger than the screen, nine across and thirteen down =====
   The tiles keep their size and the view follows the Glimmerkin up and down. A small map in the top panel shows the whole
   world: where the Glimmerkin is, where the portal waits, and the part on screen. Once in a wild world the party can
   rest by a fire and every little gets a spark back. */
const mapCell = w => w.W > 9 ? 4 : 6;   // px per tile on the map in the top panel: smaller for a great world (4.4.32)
const WILD_REGION = 2;     // wild worlds are offered from the journey's third region
const wildOpen = () => unlocked('journey') && !!S.reg && S.reg.i >= WILD_REGION;
// Lays a world out for scrolling: tiles the size a realm's would be (seven by nine on screen), with the view moving
// across and down the world. False for a world that is not wild.
function wildLayout(q, ah) {
  const w = q.world; if (!isWild(w)) return false;
  const vw = VW - 16, ts = Math.max(30, Math.floor(Math.min(vw / 7, ah / 9, 76)));
  const top = topIn + 10, left = 8, spanX = Math.max(0, w.W * ts - vw), spanY = Math.max(0, w.H * ts - ah), prev = q.scroll;
  const fit = (v, span) => Math.max(0, Math.min(span, v));
  q.ts = ts;
  q.scroll = { top, left, ah, vw, spanX, spanY, cx: prev ? fit(prev.cx, spanX) : fit((w.start.x + 0.5) * ts - vw / 2, spanX), cy: prev ? fit(prev.cy, spanY) : fit((w.start.y + 0.5) * ts - ah / 2, spanY) };
  wildPlace(q);
  // the background, the size of the screen, and the tiles, the size of the world plus a border of two
  const bg = q.bgc || (q.bgc = document.createElement('canvas')); bg.width = cv.width; bg.height = cv.height;
  const b = bg.getContext('2d'), B = q.B; b.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = b.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, B.bg[0]); g.addColorStop(1, B.bg[1]); b.fillStyle = g; b.fillRect(0, 0, VW, VH);
  glow(b, VW * 0.2, VH * 0.3, VW * 0.7, B.accent[0], B.accent[1], B.accent[2], 0.1); glow(b, VW * 0.85, VH * 0.75, VW * 0.6, B.fl[0], 60, 50, 0.14);
  const sc = q.stat || (q.stat = document.createElement('canvas')), SW = (w.W + 4) * ts, SH = (w.H + 4) * ts; sc.width = Math.ceil(SW * DPR); sc.height = Math.ceil(SH * DPR);
  const c = sc.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, SW, SH);
  if (w.shape) shapeGround(c, q, 2 * ts, 2 * ts);   // a great world stands by itself in the open, like any shaped world
  for (let y = -2; y <= w.H + 1; y++) for (let x = -2; x <= w.W + 1; x++) {
    const out = x < 0 || y < 0 || x >= w.W || y >= w.H, X = (x + 2) * ts, Y = (y + 2) * ts;
    if (w.shape && (out || w.cells[y * w.W + x].out)) continue;
    if (out) { c.globalAlpha = 0.55; drawWall(c, X, Y, ts, B, w.seed + x * 131 + y * 17); c.globalAlpha = 1; continue; }
    const cell = w.cells[y * w.W + x];
    if (cell.t === 'wall') drawWall(c, X, Y, ts, B, w.seed + x * 131 + y * 17);
    else if (cell.t === 'floor') drawFloor(c, X, Y, ts, B, w.seed + y * w.W + x);
  }
  return true;
}
// where the world's corner sits on screen for the view as it is
function wildPlace(q) { const s = q.scroll, w = q.world; q.ox = Math.round(s.spanX ? s.left - s.cx : (VW - q.ts * w.W) / 2); q.oy = Math.round(s.spanY ? s.top - s.cy : s.top + (s.ah - q.ts * w.H) / 2); }
// Each frame: the view eases towards the Glimmerkin, then the background and the tiles are drawn where it now is.
function wildFrame(c, q, dt) {
  const s = q.scroll, ts = q.ts, k = Math.min(1, dt * 5);
  const wx = Math.max(0, Math.min(s.spanX, (q.fx + 0.5) * ts - s.vw / 2)), wy = Math.max(0, Math.min(s.spanY, (q.fy + 0.5) * ts - s.ah / 2));
  s.cx += (wx - s.cx) * k; s.cy += (wy - s.cy) * k; if (Math.abs(wx - s.cx) < 0.3) s.cx = wx; if (Math.abs(wy - s.cy) < 0.3) s.cy = wy;
  wildPlace(q);
  c.drawImage(q.bgc, 0, 0, VW, VH);
  c.save(); c.beginPath(); c.rect(0, s.top - 6, VW, s.ah + 16); c.clip();   // the world stays in the play area: restored before the map
  c.drawImage(q.stat, q.ox - 2 * ts, q.oy - 2 * ts, q.stat.width / DPR, q.stat.height / DPR);
}
// The map sits in the top panel, under the sound button, beside the hints: never over the tiles, so it can never catch a
// tap meant for one. The panel grows to hold it, and the play area starts below the panel as always.
function isWild(w) { return !!w && w.W * w.H > 63 && (!w.shape || w.shape === 'great'); }   // a shaped world (4.4.30) is wider but fits the screen
function wildHud() {
  const on = scene === 'quest' && !!Q && isWild(Q.world), el = $('#q-map');
  ui.hudQuest.classList.toggle('wild', on); el.hidden = !on;
  if (!on) { ui.hudQuest.style.minHeight = ''; return; }
  const w = Q.world, mw = w.W * mapCell(w) + 8, mh = w.H * mapCell(w) + 8;
  el.style.width = mw + 'px'; el.style.height = mh + 'px'; el.width = Math.ceil(mw * DPR); el.height = Math.ceil(mh * DPR);
  ui.hudQuest.style.minHeight = (el.offsetTop + mh - 8) + 'px';
}
function wildMap(c, q) {
  c.restore();   // the clip set in wildFrame
  if (ui.hud.offsetTop + ui.hud.offsetHeight !== topIn) measure();   // the panel changed height: the play area follows it
  const w = q.world, el = $('#q-map'), mw = w.W * mapCell(w) + 8, mh = w.H * mapCell(w) + 8;
  if (!el.hidden) wildMapDraw(el.getContext('2d'), q, mw, mh, el);
  wildChevrons(c, q);
}
function wildMapDraw(c, q, mw, mh, el) {
  const w = q.world, u = mapCell(w), s = q.scroll, ts = q.ts;
  c.setTransform(el.width / mw, 0, 0, el.height / mh, 0, 0); c.clearRect(0, 0, mw, mh);
  c.save(); rrect(c, 0.5, 0.5, mw - 1, mh - 1, 8); c.fillStyle = 'rgba(18,13,34,.82)'; c.fill(); c.strokeStyle = 'rgba(196,178,255,.35)'; c.lineWidth = 1; c.stroke();
  for (let k = 0; k < w.cells.length; k++) {
    const x = k % w.W, y = (k - x) / w.W, cell = w.cells[k]; if (cell.out || (q.seen && !q.seen[k])) continue;   // in the dark, only what has been seen
    c.fillStyle = cell.t === 'wall' ? '#3b2f5c' : cell.t === 'ob' && !cell.cleared ? '#8a6a4a' : cell.enemy ? '#7a3f7a' : '#5a8f6a';
    c.fillRect(4 + x * u, 4 + y * u, u - 1, u - 1);
  }
  const dot = (x, y, col) => { c.fillStyle = col; c.beginPath(); c.arc(4 + (x + 0.5) * u, 4 + (y + 0.5) * u, u * 0.48, 0, TAU); c.fill(); };
  dot(w.exit.x, w.exit.y, q.loot.shards >= w.need ? '#c7a8ff' : '#8c7cb0');
  if (w.rest && !q.rested) dot(w.rest.x, w.rest.y, '#ffb347');
  if (w.quick) dot(w.quick.x, w.quick.y, q.loot.shards >= w.need ? '#8ff0d8' : '#5f8f88');
  dot(q.fx, q.fy, '#ff8fb3');
  c.strokeStyle = '#ffcf6b'; c.lineWidth = 1.5; c.strokeRect(3.5 + (s.left - q.ox) / ts * u, 3.5 + (s.top - q.oy) / ts * u, Math.min(w.W, s.vw / ts) * u + 1, Math.min(w.H, s.ah / ts) * u);
  c.restore();
}
// more of the world this way: a soft chevron at an edge with more beyond it
function wildChevrons(c, q) {
  const s = q.scroll, ts = q.ts;
  const a = 0.45 + 0.25 * Math.sin(T * 3); c.save(); c.strokeStyle = 'rgba(255,233,160,' + a + ')'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  const chev = (x, y, dx, dy) => { c.beginPath(); c.moveTo(x - 10 * dy - 8 * dx, y - 10 * dx - 8 * dy); c.lineTo(x, y); c.lineTo(x + 10 * dy - 8 * dx, y + 10 * dx - 8 * dy); c.stroke(); };
  if (s.cy > ts * 0.5) chev(VW / 2, s.top + 10, 0, -1);
  if (s.cy < s.spanY - ts * 0.5) chev(VW / 2, s.top + s.ah - 10, 0, 1);
  if (s.cx > ts * 0.5) chev(s.left + 10, s.top + s.ah / 2, -1, 0);
  if (s.cx < s.spanX - ts * 0.5) chev(s.left + s.vw - 10, s.top + s.ah / 2, 1, 0);
  c.restore();
}

/* The rest spot: a little fire on open floor. Walking onto it once, the party sits for a moment and every little gets a
   spark back, up to what it can carry. While every little is full, the fire waits. */
function restStep(q, k) {
  const w = q.world; if (!w.cells[k].rest || q.rested) return;
  const low = q.lits.filter(f => f.sp < f.max && !f.stationed);
  if (!low.length) { if (!q.restTold) { q.restTold = true; toast('A rest spot. Every little is full of sparks, so the fire will wait for later.', 3600); } return; }
  q.rested = true; const [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  low.forEach(f => { f.sp++; }); q.acted = true;
  burst(mx, my, 18, 30, { kind: 'star', v: 110, size: 5 }); sfx('purr');
  toast('Rest by the fire. ' + (low.length === 1 ? low[0].l.name + ' gets a spark back.' : 'Each little that was low gets a spark back.'), 3600);
  updateQuestHud(); save();
}
function drawRestSpot(c, X, Y, s, t, used) {
  const cx = X + s / 2, by = Y + s * 0.74; c.save();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, by + s * 0.04, s * 0.28, s * 0.08, 0, 0, TAU); c.fill();
  c.strokeStyle = '#6b4a2f'; c.lineWidth = Math.max(2, s * 0.07); c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx - s * 0.22, by + s * 0.02); c.lineTo(cx + s * 0.18, by - s * 0.08); c.moveTo(cx + s * 0.22, by + s * 0.02); c.lineTo(cx - s * 0.18, by - s * 0.08); c.stroke();
  if (used) { c.fillStyle = 'rgba(255,140,60,.5)'; c.beginPath(); c.arc(cx, by - s * 0.04, s * 0.06, 0, TAU); c.fill(); c.restore(); return; }
  glow(c, cx, by - s * 0.18, s * 0.5, 30, 100, 60, 0.35 + 0.08 * Math.sin(t * 7));
  const f = 1 + 0.08 * Math.sin(t * 11);
  c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(cx - s * 0.13, by - s * 0.04); c.quadraticCurveTo(cx - s * 0.12, by - s * 0.3 * f, cx, by - s * 0.44 * f); c.quadraticCurveTo(cx + s * 0.12, by - s * 0.3 * f, cx + s * 0.13, by - s * 0.04); c.closePath(); c.fill();
  c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(cx - s * 0.06, by - s * 0.05); c.quadraticCurveTo(cx - s * 0.05, by - s * 0.2 * f, cx, by - s * 0.28 * f); c.quadraticCurveTo(cx + s * 0.05, by - s * 0.2 * f, cx + s * 0.06, by - s * 0.05); c.closePath(); c.fill();
  c.restore();
}
