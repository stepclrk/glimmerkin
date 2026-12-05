/* ===== Weather (section 4.4.21): rain, fog or wind for the visit, rolled by the generator (weatherFor in core.js) =====
   Rain fills a dry hollow into a new path a little while after arriving; fog shortens how far you see; wind now and then
   pushes the Glimmerkin a step. None of it is ever needed to finish the world. */
const WEATHER = {
  rain: { name: 'Rain', text: 'Rain for this visit. A little while after you arrive it fills a dry hollow in a wall into a new path. You never need it to finish.' },
  fog: { name: 'Fog', text: 'Fog for this visit. You see only a few steps around your Glimmerkin. The world is just the same underneath.' },
  wind: { name: 'Wind', text: 'Wind for this visit. Now and then a gust pushes your Glimmerkin a step, never into anything.' }
};
const RAIN_FILL = 8, GUST_GAP = [9, 14];
const weatherOpen = () => unlocked('weather');
function weatherStart(q) {
  const id = q.world.weather; if (!id) return;
  q.wx = { id, t: 0, gust: rnd(GUST_GAP[0], GUST_GAP[1]), drops: [] };
  if (!S.j.weatherTold[id]) { S.j.weatherTold[id] = 1; setTimeout(() => { if (Q === q && scene === 'quest') toast(WEATHER[id].text, 4800); }, 2000); }
}
const windStep = q => WDIRS[q.world.windDir || 0];
function weatherTick(q, dt) {
  const X = q.wx, w = q.world, fast = window.__fast ? 3 : 1; X.t += dt * fast;
  const held = q.busy || q.done || q.walking || !ui.sheet.hidden || q.lits.some(f => f.busy);
  if (X.id === 'rain' && w.hollow && !X.filled && X.t >= RAIN_FILL && !held) {
    const k = w.hollow.y * w.W + w.hollow.x, c = w.cells[k]; X.filled = true; c.t = 'floor'; c.puddle = true;
    const [mx, my] = cellMid(w.hollow.x, w.hollow.y); burst(mx, my, 20, 200, { v: 120, size: 4 }); sfx('wave');
    toast('The rain has filled a dry hollow into a new path.', 3200);
  }
  if (X.id === 'wind' && !held) {
    X.gust -= dt * fast; if (X.gust > 0) return; X.gust = rnd(GUST_GAP[0], GUST_GAP[1]);
    const [dx, dy] = windStep(q), x = q.px + dx, y = q.py + dy, k = y * w.W + x;
    if (x < 0 || y < 0 || x >= w.W || y >= w.H) return;
    const c = w.cells[k]; if (!moverBare(w, k) || c.quick || c.puddle || (typeof rollerAt === 'function' && rollerAt(q, k))) return;
    const x0 = q.px, y0 = q.py; q.px = x; q.py = y; q.goingTo = k; sfx('gust'); X.gusts = (X.gusts || 0) + 1;
    anim(0.3, u => { q.fx = lerp(x0, x, ease(u)); q.fy = lerp(y0, y, ease(u)); }).then(() => { if (Q !== q) return; q.fx = x; q.fy = y; q.goingTo = -1; q.trail.unshift(k); if (q.trail.length > 6) q.trail.length = 6; });
    if (!q.gustTold) { q.gustTold = true; toast('A gust pushes ' + S.pet.name + ' a step.', 2400); }
  }
}
function drawHollow(c, X, Y, s, t) {
  c.save(); c.fillStyle = 'rgba(30,22,16,.5)'; c.beginPath(); c.ellipse(X + s / 2, Y + s * 0.62, s * 0.32, s * 0.14, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(160,200,240,.35)'; c.lineWidth = Math.max(1, s * 0.03); c.stroke(); c.restore();
}
function drawPuddle(c, X, Y, s, t, B, seed) {
  drawFloor(c, X, Y, s, B, seed);
  c.save(); const g = c.createRadialGradient(X + s / 2, Y + s / 2, s * 0.05, X + s / 2, Y + s / 2, s * 0.45); g.addColorStop(0, 'rgba(120,190,240,.55)'); g.addColorStop(1, 'rgba(80,150,220,.15)');
  c.fillStyle = g; rrect(c, X + s * 0.1, Y + s * 0.18, s * 0.8, s * 0.66, s * 0.3); c.fill();
  c.strokeStyle = 'rgba(220,240,255,.5)'; c.lineWidth = Math.max(1, s * 0.025); c.beginPath(); c.arc(X + s / 2, Y + s / 2, s * (0.12 + 0.06 * ((t * 0.8) % 1)), 0, TAU); c.stroke(); c.restore();
}
// over everything in the play area: the rain, the fog or the wind
function drawQuestWeather(c, q, dt) {
  const X = q.wx, top = q.scroll ? q.scroll.top : topIn, bot = VH - botIn; if (!X || REDUCED && X.id !== 'fog') return;
  if (X.id === 'rain') {
    while (X.drops.length < 60) X.drops.push({ x: Math.random() * VW, y: top + Math.random() * (bot - top), v: rnd(380, 520) });
    c.save(); c.strokeStyle = 'rgba(190,215,255,.35)'; c.lineWidth = 1.2; c.beginPath();
    for (const d of X.drops) { d.y += d.v * dt; d.x -= d.v * dt * 0.18; if (d.y > bot) { d.y = top; d.x = Math.random() * VW * 1.2; } c.moveTo(d.x, d.y); c.lineTo(d.x + 3, d.y - 12); }
    c.stroke(); c.restore();
  } else if (X.id === 'fog') {
    const ts = q.ts, cx = q.ox + (q.fx + 0.5) * ts, cy = q.oy + (q.fy + 0.5) * ts, g = c.createRadialGradient(cx, cy, ts * 1.6, cx, cy, ts * 3.6);
    g.addColorStop(0, 'rgba(210,214,228,0)'); g.addColorStop(1, 'rgba(196,200,216,.93)'); c.save(); c.fillStyle = g; c.fillRect(0, top - 10, VW, bot - top + 20); c.restore();
  } else if (X.id === 'wind') {
    const [dx, dy] = windStep(q); while (X.drops.length < 14) X.drops.push({ x: Math.random() * VW, y: top + Math.random() * (bot - top), v: rnd(160, 260), l: rnd(18, 40) });
    c.save(); c.strokeStyle = 'rgba(235,245,255,.22)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
    for (const d of X.drops) { d.x += dx * d.v * dt; d.y += dy * d.v * dt; if (d.x < -40 || d.x > VW + 40 || d.y < top - 40 || d.y > bot + 40) { d.x = dx ? (dx > 0 ? -30 : VW + 30) : Math.random() * VW; d.y = dy ? (dy > 0 ? top - 30 : bot + 30) : top + Math.random() * (bot - top); } c.moveTo(d.x, d.y); c.lineTo(d.x - dx * d.l, d.y - dy * d.l); }
    c.stroke(); c.restore();
  }
}
const weatherName = q => q.world.weather ? WEATHER[q.world.weather].name : '';
function openWeather() { const id = Q && Q.world.weather; if (!id) return; openSheet('<h2>Weather: ' + WEATHER[id].name.toLowerCase() + '</h2><p>' + esc(WEATHER[id].text) + '</p>' + crossText(Q) + '<div class="btns"><button class="btn main" data-do="ok">Got it</button></div>', { ok: closeSheet }); }
