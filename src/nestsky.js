/* ===== Weather at the nest (section 4.3.5) =====
   Over the seasons' falling flakes, petals, seeds and leaves (4.4.5), the nest now has weather of its own, two hours
   at a time, rolled from the local day and the hour alone: clear, rain, snow (in winter only) or wind, more of each in
   the season it suits, and a rainbow in the daytime after rain. The littles answer it: in snow one builds a
   snow-little beside it, in rain they shelter under leaves and splash in the puddles, and in wind they hold on and
   hop. It draws on no chance of its own, so the rest of the nest goes on exactly as before. Weather changes nothing in care, quests or the balance of the game. */
const NEST_SKY = { clear: 'Clear', rain: 'Rain', snow: 'Snow', wind: 'Wind', rainbow: 'Rainbow' };
const NEST_SKY_ODDS = {   // out of 1, for each season: what is left over is clear
  winter: { snow: 0.4, wind: 0.2 }, spring: { rain: 0.35, wind: 0.15 }, summer: { rain: 0.15, wind: 0.15 }, autumn: { rain: 0.3, wind: 0.3 }
};
const NEST_SKY_HOURS = 2;
function nestSkyRoll(day, block, sn) { const r = RNG((day * 7919 + block * 104729 + 17) >>> 0).f(), o = NEST_SKY_ODDS[sn]; let a = 0; for (const k in o) { a += o[k]; if (r < a) return k; } return 'clear'; }
/* The weather at the nest now. */
function nestSkyNow() {
  const d = new Date(), h = d.getHours(), day = localDay(), sn = seasonNow(), block = Math.floor(h / NEST_SKY_HOURS), k = nestSkyRoll(day, block, sn);
  if (k === 'clear' && h >= 7 && h < 19 && (block ? nestSkyRoll(day, block - 1, sn) : nestSkyRoll(day - 1, 24 / NEST_SKY_HOURS - 1, sn)) === 'rain') return 'rainbow';
  return k;
}
/* Once a few seconds: what the weather is. Nothing here draws on Math.random, so the nest's other chances are untouched. */
function nestSkyTick(H) {
  if (H.nsAt && T - H.nsAt < 5) return; H.nsAt = T || 0.01; const k = nestSkyNow();
  if (k !== H.nsk) { H.nsk = k; H.nsMan = null; }
}
/* A little's turn to hop, now and then, by the clock: in rain a splash, in wind a hold on. */
function nestSkyHop(f, rate) { const b = Math.floor(T * rate + f.i * 0.37); if (f.nsB === undefined) f.nsB = b; if (b === f.nsB) return false; f.nsB = b; return (b + f.i) % 3 === 0; }
/* The rainbow, behind the isle. */
function nestSkyBack(c, H) {
  nestSkyTick(H); if (H.nsk !== 'rainbow') return;
  const cx = H.cx, cy = H.gy + H.ry * 0.2, R = H.rx * 1.25; c.save(); c.lineWidth = Math.max(5, H.baseS * 0.07); c.globalAlpha = 0.38 * (1 - H.night);
  ['#ff6b6b', '#ffb347', '#ffe66b', '#7ee081', '#6bb7ff', '#a98bff'].forEach((col, j) => { c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, R - j * c.lineWidth, Math.PI, TAU); c.stroke(); });
  c.restore();
}
/* Puddles on the isle while it rains. */
function nestSkyGround(c, H) {
  if (H.nsk !== 'rain') return; const { cx, gy, rx, ry } = H;
  for (const [dx, dy, s] of [[-0.6, 0.35, 1], [0.55, 0.45, 0.8], [-0.15, 0.7, 0.7]]) { const x = cx + dx * rx, y = gy + dy * ry, w = rx * 0.14 * s; c.fillStyle = 'rgba(150,200,255,.35)'; c.beginPath(); c.ellipse(x, y, w, w * 0.32, 0, 0, TAU); c.fill(); if (!REDUCED) { const u = ((T * 0.8 + dx) % 1 + 1) % 1; c.strokeStyle = 'rgba(220,240,255,' + (0.6 * (1 - u)) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, w * u, w * u * 0.32, 0, 0, TAU); c.stroke(); } }
}
/* In snow, a snow-little beside one little on the isle, with its label for a while. */
function nestSkyEnts(c, H, ents, bs) {
  if (H.nsk !== 'snow') return; const f = H.lits.find(f => !(f.perch >= 0) && f.x !== undefined); if (!f) return;
  if (!H.nsMan) H.nsMan = { id: f.l.id, t: T }; const g = H.lits.find(q => q.l.id === H.nsMan.id) || f, x = g.hx + bs * 0.32, y = g.hy + 2, s = bs * 0.2;
  H.nsSnowman = { x, y: y - s * 1.8 };
  ents.push({ y, draw: () => {
    c.save(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y, s * 0.6, s * 0.16, 0, 0, TAU); c.fill(); c.fillStyle = '#f6f9ff'; c.strokeStyle = 'rgba(120,140,190,.6)'; c.lineWidth = 1;
    c.beginPath(); c.arc(x, y - s * 0.45, s * 0.5, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y - s * 1.18, s * 0.34, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#241b4c'; c.beginPath(); c.arc(x - s * 0.12, y - s * 1.24, s * 0.05, 0, TAU); c.arc(x + s * 0.12, y - s * 1.24, s * 0.05, 0, TAU); c.fill();
    c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(x, y - s * 1.16); c.lineTo(x + s * 0.3, y - s * 1.1); c.lineTo(x, y - s * 1.06); c.fill();
    c.fillStyle = hsl(EL_HUE[g.l.kind] || 280, 80, 60); c.fillRect(x - s * 0.36, y - s * 0.92, s * 0.72, s * 0.1); c.restore();
  } });
}
/* In front of everything: rain and leaves held over heads, gusts of wind, and heavier snow. */
function nestSkyFront(c, H, dt) {
  const k = H.nsk, bs = H.baseS; if (!k || k === 'clear' || k === 'rainbow') return;
  if (k === 'rain') {
    c.fillStyle = 'rgba(30,40,90,.12)'; c.fillRect(0, 0, VW, VH);
    const n = REDUCED ? 30 : 80; c.save(); c.strokeStyle = 'rgba(210,228,255,.5)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) { const u = (i * 0.618034) % 1, v = (i * 0.381966 + T * (1.5 + (i % 4) * 0.15) * (REDUCED ? 0.2 : 1)) % 1, x = u * (VW + 30) - v * 12, y = topIn + v * (VH - topIn - botIn); c.moveTo(x, y); c.lineTo(x - 4, y + 13); }
    c.stroke(); c.restore();
    H.nsLeaves = 0;
    for (const f of H.lits) { if (f.x === undefined || (H.carry && H.carry.id === f.l.id)) continue; const x = f.x, y = f.y + (f.perch >= 0 ? f.bob || 0 : 0) - (f.hop || 0) - bs * 0.42; H.nsLeaves++;
      c.save(); c.translate(x, y); c.rotate(Math.sin(T * 1.3 + f.i) * 0.12); c.fillStyle = '#4fa86a'; c.beginPath(); c.moveTo(-bs * 0.2, 0); c.quadraticCurveTo(0, -bs * 0.16, bs * 0.2, 0); c.quadraticCurveTo(0, -bs * 0.05, -bs * 0.2, 0); c.fill();
      c.strokeStyle = '#2f6b4a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -bs * 0.06); c.lineTo(0, bs * 0.1); c.stroke(); c.restore(); }
    if (!REDUCED) for (const f of H.lits) if (!(f.perch >= 0) && f.x !== undefined && nestSkyHop(f, 0.7)) { f.hop = bs * 0.12; f.nsSplash = T; }
    for (const f of H.lits) if (f.nsSplash && T - f.nsSplash < 0.6) { const u = (T - f.nsSplash) / 0.6; c.strokeStyle = 'rgba(200,230,255,' + (0.8 * (1 - u)) + ')'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(f.x, f.y, bs * 0.25 * u + 4, (bs * 0.25 * u + 4) * 0.3, 0, 0, TAU); c.stroke(); }
  } else if (k === 'wind') {
    c.save(); c.strokeStyle = 'rgba(240,245,255,.35)'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const u = ((T * (0.5 + i * 0.07) + i * 0.37) % 1.4) - 0.2, y = topIn + 60 + i * (VH - topIn - botIn - 120) / 7, x = u * VW; c.beginPath(); c.moveTo(x - 40, y); c.quadraticCurveTo(x - 10, y - 8, x + 20, y); c.stroke(); }
    c.restore();
    for (let i = 0; i < 6; i++) { const u = ((T * 0.35 + i / 6) % 1), x = u * (VW + 40) - 20, y = topIn + 80 + ((i * 97) % (VH - topIn - botIn - 160)) + Math.sin(T * 3 + i) * 14; c.save(); c.translate(x, y); c.rotate(T * 4 + i); c.fillStyle = hsl(20 + i * 12, 80, 50); c.beginPath(); c.ellipse(0, 0, 5, 2.5, 0, 0, TAU); c.fill(); c.restore(); }
    if (!REDUCED) for (const f of H.lits) if (!(f.perch >= 0) && f.x !== undefined && nestSkyHop(f, 0.5)) f.hop = bs * 0.06;
  } else if (k === 'snow') {
    if (H.nsMan && H.nsSnowman && T - H.nsMan.t < 8) villageLabel(c, H.nsSnowman.x, H.nsSnowman.y, 'A snow-little');
    c.save(); c.fillStyle = 'rgba(248,251,255,.85)'; const n = REDUCED ? 20 : 60;
    for (let i = 0; i < n; i++) { const u = (i * 0.618034) % 1, v = (i * 0.381966 + T * (0.05 + (i % 5) * 0.012)) % 1, x = (u + Math.sin(T * 0.8 + i) * 0.02) * VW, y = topIn + v * (VH - topIn - botIn); c.beginPath(); c.arc(x, y, 1.6 + (i % 3) * 0.8, 0, TAU); c.fill(); }
    c.restore();
  }
}
