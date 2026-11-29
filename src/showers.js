/* ===== Rain showers in the garden (section 4.4.23) =====
   Every few hours a shower falls on the garden. It waters every bed that is waiting to be tended, in every quarter,
   whether anyone is there or not, as a little of the right kind would (so a flower can still open glimmering). While it
   rains the littles dance, and when it stops a rainbow stands for a while, ending over a hidden place not found yet.
   Showers come from the clock and the nest's seed alone: one in each SHOWER_GAP, at a time of its own within it. The
   first can fall only an hour after the garden has heard of showers (S.garden.rainFrom), so nothing changes at once. */
const SHOWER_GAP = 3 * 3600000, SHOWER_LEN = 6 * 60000, RAINBOW_LEN = 15 * 60000;
const showerOff = () => gardenSeed() % SHOWER_GAP;
const showerSlot = t => Math.floor((t - showerOff()) / SHOWER_GAP);
function showerStart(n) { const r = RNG((gardenSeed() ^ Math.imul(n | 0, 0x9e3779b1)) >>> 0); return n * SHOWER_GAP + showerOff() + Math.floor(r.f() * (SHOWER_GAP - SHOWER_LEN - RAINBOW_LEN)); }
const rainFrom = () => { const g = ensureGarden(); if (g.rainFrom === undefined) g.rainFrom = Date.now() + 3600000; return g.rainFrom; };
/* The shower after time t, or Infinity: what waters a bed that began to wait at t. */
function nextShower(t) { const from = rainFrom(); for (let n = showerSlot(Math.max(t, from)), i = 0; i < 3; i++, n++) { const s = showerStart(n); if (s > t && s >= from) return s; } return Infinity; }
/* What the sky is doing now: rain, a rainbow after rain, or nothing. */
function showerNow(now) {
  now = now || Date.now(); const from = rainFrom();
  for (const n of [showerSlot(now), showerSlot(now) - 1]) { const s = showerStart(n); if (s < from) continue; if (now >= s && now < s + SHOWER_LEN) return { st: 'rain', s, n }; if (now >= s + SHOWER_LEN && now < s + SHOWER_LEN + RAINBOW_LEN) return { st: 'bow', s, n }; }
  return null;
}
/* The hidden place of this quarter that the rainbow of shower n ends over: one not found yet, or none. */
function rainbowHide(n) { if (!GA) return -1; const left = GA.M.hides.map((h, i) => i).filter(i => !here().open[i]); return left.length ? left[((n % left.length) + left.length) % left.length] : -1; }
/* Each frame in the garden: say when a shower starts or stops, set littles dancing, draw the rain and the rainbow. */
function drawShower(c, A, X, Y, ts, dt) {
  const w = showerNow(), st = w ? w.st : null, g = ensureGarden();
  if (st !== A.sky) {
    const was = A.sky; A.sky = st;
    if (st === 'rain') { toast(!g.rainTold ? 'A rain shower! Rain waters every bed that needs tending, in every quarter, and the littles dance in it. Showers come every few hours.' : was === undefined ? 'It is raining in the garden. The beds are being watered.' : 'A rain shower! Every bed that needs tending is watered.', 4800); g.rainTold = 1; sfx('wave'); save(); }
    else if (st === 'bow') { const i = rainbowHide(w.n); toast(was === 'rain' ? 'The rain stops, and a rainbow comes out.' + (i >= 0 ? ' It ends over a hidden place you have not found yet.' : '') : i >= 0 ? 'A rainbow, after the rain. It ends over a hidden place you have not found yet.' : 'A rainbow, after the rain.', 4600); if (was === 'rain') sfx('tinkle'); }
  }
  if (!st) return;
  if (st === 'rain') {
    c.fillStyle = 'rgba(40,60,110,.16)'; c.fillRect(0, 0, VW, VH);
    A.lits.forEach((f, i) => { if (!f.hide && !f.play && !(f.busy > 0) && f.hop <= 0 && (REDUCED ? false : Math.random() < dt * 0.9)) f.hop = 1; });
    const n = REDUCED ? 30 : 90, sp = REDUCED ? 0.2 : 1; c.save(); c.strokeStyle = 'rgba(220,235,255,.55)'; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) { const u = (i * 0.618034) % 1, v = ((i * 0.381966 + T * (1.6 + (i % 5) * 0.12) * sp) % 1), x = u * (VW + 40) - 20 - v * 14, y = topIn + v * (VH - topIn); c.moveTo(x, y); c.lineTo(x - 5, y + 14); }
    c.stroke(); c.restore(); return;
  }
  // the rainbow: fading in and out, its foot on the way in to a hidden place not found yet
  const now = Date.now(), e = w.s + SHOWER_LEN, k = Math.min(1, (now - e) / 20000, (e + RAINBOW_LEN - now) / 20000), i = rainbowHide(w.n), h = i >= 0 ? A.M.hides[i] : null;
  const fx = h ? h.door.x + 0.5 : A.M.W / 2 + 3, fy = h ? h.door.y + 0.3 : A.M.H / 2, R = 5.5, left = fx > A.M.W / 2, cx = left ? fx - R : fx + R;
  c.save(); c.globalAlpha = 0.42 * Math.max(0, k); c.lineWidth = ts * 0.2;
  ['#ff6b6b', '#ffb347', '#ffe66b', '#7ee081', '#6bb7ff', '#a98bff'].forEach((col, j) => { c.strokeStyle = col; c.beginPath(); c.arc(X(cx), Y(fy), (R - j * 0.2) * ts, Math.PI, TAU); c.stroke(); });
  c.restore();
  if (!h || k <= 0) return;
  const sx = X(fx), sy = Y(fy) - ts * 0.15, pulse = REDUCED ? 1 : 1 + Math.sin(T * 4) * 0.12;
  c.save(); c.globalAlpha = Math.max(0, k); glow(c, sx, sy, ts * 0.7, 50, 100, 75, 0.5); c.fillStyle = '#ffe58a'; starPath(c, sx, sy, ts * 0.2 * pulse, ts * 0.085 * pulse, 5, -Math.PI / 2); c.fill(); c.restore();
  villageLabel(c, sx, sy - ts * 0.5, 'The rainbow ends here');
}
/* On the garden map, a star where the rainbow ends. */
function rainbowOnMap(c, s) {
  const w = showerNow(); if (!w || w.st !== 'bow') return; const i = rainbowHide(w.n); if (i < 0) return; const h = GA.M.hides[i];
  c.fillStyle = '#ffd34d'; c.strokeStyle = '#241b4c'; c.lineWidth = 1.2; starPath(c, (h.door.x + 0.5) * s, (h.door.y + 0.5) * s, s * 0.9, s * 0.4, 5, -Math.PI / 2); c.fill(); c.stroke();
}
