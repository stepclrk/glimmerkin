/* ===== Home: the nest on the floating isle ===== */
const home = { pa: { squash: 0, hopY: 0, hopV: 0, mood: null, moodT: 0 }, lits: [], eggs: [], rubAcc: 0, strokes: 0, proj: [], stars: [], shrooms: [], far: [], look: null, petS: 120, baseS: 120, cx: 0, gy: 0, rx: 0, ry: 0, sky: ['#0a0820', '#261c50'], night: 1, skyAt: 0, zT: 0, flies: [],
  ball: { x: 0.45, vx: 0, hopY: 0, hopV: 0, spin: 0 }, boxT: 0, playT: 0, stoneLit: [0, 0, 0, 0, 0, 0, 0, 0], stonePos: [], tuneT: 2, tuneI: 0, kick: [0, 0, 0, 0, 0, 0], chimePos: [], trader: null, traderAt: 0 };
const SKY = [[0, [10, 8, 32], [38, 28, 80]], [5, [24, 18, 60], [92, 54, 108]], [7, [56, 60, 138], [232, 150, 152]], [10, [50, 82, 158], [146, 208, 204]], [16, [56, 70, 150], [196, 196, 186]], [18.5, [44, 30, 96], [238, 140, 112]], [20.5, [20, 14, 56], [112, 52, 112]], [24, [10, 8, 32], [38, 28, 80]]];
function skyAt(h) { let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], u = (h - a[0]) / (b[0] - a[0]), mix = (p, q) => 'rgb(' + p.map((v, k) => Math.round(lerp(v, q[k], u))).join(',') + ')'; return [mix(a[1], b[1]), mix(a[2], b[2])]; }
function nightAt(h) { return h < 5 || h >= 21 ? 1 : h < 7 ? (7 - h) / 2 : h > 19 ? (h - 19) / 2 : 0; }

function rebuildHome() {
  const H = home; H.look = petLook(S.pet);
  const old = new Map(H.lits.map(f => [f.l.id, f]));
  H.lits = S.littles.map((l, i) => { const o = old.get(l.id) || {}; return { l, L: lookOf(l), i, x: o.x, y: o.y, tx: 0, ty: 0, wt: 0, hop: 0 }; });
  const day = Math.floor(Date.now() / 86400000), r = RNG(day * 31 + S.pet.seed);
  H.shrooms = []; for (let i = 0; i < 7; i++) H.shrooms.push({ a: r.f() * TAU, hue: r.pick([48, 170, 300, 200, 330]), s: 0.6 + r.f() * 0.7, kind: r.chance(0.3) ? 'flower' : 'shroom', ph: r.f() * TAU });
  H.far = []; for (let i = 0; i < 3; i++) H.far.push({ x: 0.3 + i * 0.3 + r.f() * 0.08, y: 0.2 + r.f() * 0.25, s: 0.5 + r.f() * 0.6, ph: r.f() * TAU });
  if (!H.stars.length) { const rs = RNG(77); for (let i = 0; i < 70; i++) H.stars.push({ x: rs.f(), y: rs.f() * 0.72, r: 0.5 + rs.f() * 1.3, sp: 0.5 + rs.f() * 2, ph: rs.f() * TAU }); for (let i = 0; i < (REDUCED ? 5 : 14); i++) H.flies.push({ ax: rs.f() * TAU, ay: rs.f() * TAU, sx: 0.2 + rs.f() * 0.5, sy: 0.3 + rs.f() * 0.5, h: rs.pick([50, 160, 300]) }); }
  H.traderAt = 0; H.idleAt = T; layoutHome();
}
function layoutHome() {
  const H = home; if (!H.look) return;
  const top = topIn + 8, bot = VH - botIn - 8 - (H.lift || 0), ah = bot - top;   // while feeding, the nest fits above the berry tray
  H.cx = VW / 2; H.gy = top + ah * 0.64; H.baseS = clamp(Math.min(VW * 0.36, ah * 0.29), 70, 190); H.petS = H.baseS * PET_SIZE[H.look.stage];
  H.rx = Math.min(VW * 0.47, 250); H.ry = H.rx * 0.2;
  // the party stands on the nest; resting littles sit on floating perches, one each, then two to a perch
  const rest = H.lits.filter(f => !S.party.includes(f.l.id)), bs = H.baseS, yU = H.gy + H.ry + bs * 0.42, yL = Math.max(yU + bs * 0.34, Math.min(H.gy + H.ry + bs * 0.92, bot - bs * 0.1));
  H.perches = [[-0.7, yU], [0.7, yU], [-0.5, yL], [0.5, yL]].map(([dx, y], p) => ({ x: H.cx + dx * H.rx, y, n: rest.filter((_, k) => PERCH_FILL[k % 8] === p).length }));
  H.cradle = { x: H.cx, y: yU }; const seats = seatResting(rest);
  H.lits.forEach(f => {
    const pi = S.party.indexOf(f.l.id);
    if (pi >= 0) { const a = PARTY_ANG[pi % 3] * D2R; f.perch = -1; f.roam = 16; f.hx = H.cx + Math.cos(a) * H.rx * 0.84; f.hy = H.gy + Math.sin(a) * H.ry * 0.86; }
    else { const st = seats.get(f), P = H.perches[st.q]; f.perch = st.q; f.roam = 2.5; f.hx = P.x + st.side * bs * 0.17; f.hy = P.y; }
    if (f.x === undefined) { f.x = f.hx; f.y = f.hy; } f.tx = f.hx; f.ty = f.hy;
  });
}
/* While the berry tray is open the nest is laid out in the space above it, so every little stays in sight to take a
   treat. The tray shows and hides at once, so the nest moves with it in the same frame; littles keep their place. */
function trayFit() {
  const H = home, open = scene === 'home' && !ui.tray.hidden && ui.tray.offsetHeight > 0;
  const want = open ? Math.max(0, Math.round(VH - botIn - 8 - (ui.tray.offsetTop - 6))) : 0;
  if (want === (H.lift || 0) || !H.look) return;
  const off = new Map(H.lits.map(f => [f, f.x === undefined ? null : { dx: f.x - f.hx, dy: f.y - f.hy }]));
  H.lift = want; layoutHome();
  for (const [f, o] of off) if (o && !(H.carry && H.carry.id === f.l.id) && !f.room) { f.x = f.hx + o.dx; f.y = f.hy + o.dy; }
}
new MutationObserver(trayFit).observe(ui.tray, { attributes: true, attributeFilter: ['hidden'], childList: true });   // before the next frame, wherever the tray opens, closes or fills
/* Which perch each resting little takes, and which side of it: friends share a perch when two must. */
function seatResting(rest) {
  const fill = PERCH_FILL.slice(0, Math.min(rest.length, 8)), count = [0, 0, 0, 0]; fill.forEach(q => count[q]++);
  const left = rest.slice(), seats = new Map(), take = (f, q, side) => { left.splice(left.indexOf(f), 1); seats.set(f, { q, side }); };
  for (const q of fill.filter((q, i) => count[q] === 2 && fill.indexOf(q) === i)) {
    let pair = null; for (let a = 0; a < left.length && !pair; a++) for (let b = a + 1; b < left.length; b++) if (areFriends(left[a].l.id, left[b].l.id)) { pair = [left[a], left[b]]; break; }
    (pair || left.slice(0, 2)).forEach((f, j) => take(f, q, j ? 1 : -1));
  }
  for (const q of fill.filter(q => count[q] === 1)) if (left.length) take(left[0], q, 0);
  left.slice().forEach((f, j) => take(f, j % 4, 0));   // more than eight: they share
  return seats;
}
const PARTY_ANG = [180, 0, 60];   // either side of the Glimmerkin, where it does not hide them, and front right: the music box has the front left
/* The Glimmerkin's size at each stage, against the nest's base size: it still grows, but leaves room around it (4.3.12). */
const PET_SIZE = [0.74, 0.85, 0.92, 0.96];
const PERCH_FILL = [0, 1, 2, 3, 2, 3, 0, 1];   // one little to each perch first; the lower, nearer perches take a second one first
/* A floating stone with a mossy top, for littles who are resting. */
function drawPerch(c, x, y, w, t, ph) {
  const bob = Math.sin(t * 1.1 + ph) * 1.5; y += bob;
  let g = c.createLinearGradient(0, y, 0, y + w * 0.9); g.addColorStop(0, '#4a3872'); g.addColorStop(1, '#1d1438'); c.fillStyle = g;
  c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.5, y + w * 0.5, x - w * 0.08, y + w * 0.9); c.quadraticCurveTo(x + w * 0.45, y + w * 0.55, x + w, y); c.closePath(); c.fill();
  glow(c, x - w * 0.05, y + w * 0.82, w * 0.4, 170, 100, 70, 0.25 + 0.1 * Math.sin(t * 1.5 + ph));
  g = c.createRadialGradient(x, y - w * 0.08, w * 0.1, x, y, w); g.addColorStop(0, '#58a886'); g.addColorStop(1, '#25615a'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(160,240,200,.45)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, Math.PI, TAU); c.stroke();
  return bob;
}
/* The egg cradle hangs from the front of the nest, so eggs no longer stand in front of the littles. */
function drawCradle(c, H, t) {
  const bs = H.baseS, { x, y } = H.cradle, n = S.eggs.length, w = bs * 0.42, sway = Math.sin(t * 0.9) * 0.025;
  c.save(); c.translate(x, H.gy + H.ry * 0.9); c.rotate(sway); const dy = y - (H.gy + H.ry * 0.9);
  c.strokeStyle = '#3d2a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-w * 0.55, 0); c.lineTo(-w * 0.9, dy); c.moveTo(w * 0.55, 0); c.lineTo(w * 0.9, dy); c.stroke();
  c.fillStyle = '#6e4326'; c.beginPath(); c.ellipse(0, dy, w, w * 0.32, 0, Math.PI, TAU); c.fill();
  H.eggs = S.eggs.map((e, i) => { const row = i < 3 ? 0 : 1, inRow = row ? n - 3 : Math.min(3, n), j = row ? i - 3 : i, ex = (j - (inRow - 1) / 2) * bs * 0.24 + (row ? bs * 0.06 : 0), ey = dy - bs * (row ? 0.2 : 0.1); return { e, i, lx: ex, ly: ey }; });
  for (const eg of H.eggs.slice().reverse()) drawItem(c, { k: 'egg', hue: eg.e.hue, warm: eg.e.warm, twin: eg.e.twin, fr: !!eg.e.kinds && !eg.e.chose, ch: eg.e.chose ? eg.e.kinds : null }, eg.lx, eg.ly, bs * 0.4, t);
  c.fillStyle = '#9a6038'; c.beginPath(); c.ellipse(0, dy, w, w * 0.32, 0, 0, Math.PI); c.fill();
  c.strokeStyle = '#5a321a'; c.lineWidth = 1.2; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * w * 0.27, dy + 2); c.lineTo(k * w * 0.22, dy + w * 0.28); c.stroke(); }
  c.strokeStyle = '#c08850'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, dy, w, w * 0.1, 0, 0, TAU); c.stroke();
  c.restore();
  for (const eg of H.eggs) { eg.x = x + eg.lx; eg.y = H.gy + H.ry * 0.9 + eg.ly; }
}
function petMouth() { const H = home; return { x: H.cx, y: H.gy - H.petS * 0.38 }; }
const owns = id => S.decor.includes(id);

/* The nest plays itself: each chime stone adds one note the tune may wander to. */
function nestMusic(dt) {
  const H = home; for (let i = 0; i < 8; i++) H.stoneLit[i] = Math.max(0, H.stoneLit[i] - dt * 1.4);
  if (S.chimes < 2) return;   // one stone alone would only ping: the tune waits for two
  if (H.song) { H.tuneT = Math.max(H.tuneT, 2); return; }   // the stones hush while the nest's song plays, and pick up two seconds after
  H.tuneT -= dt; if (H.tuneT > 0) return;
  H.tuneT = (S.pet.asleep ? 1.7 : 0.85) * (Math.random() < 0.3 ? 2 : 1);
  if (!S.sound || !AC || AC.state !== 'running' || document.hidden || Math.random() < 0.18) return;
  H.tuneI = clamp(H.tuneI + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)], 0, S.chimes - 1);
  sfx('note', CHIME_NOTES[H.tuneI]); H.stoneLit[H.tuneI] = 1;
  if (!S.j.chimeTold && scene === 'home') { S.j.chimeTold = true; toast('Chime stones sing. Find more and the nest\'s tune grows.', 4200); save(); }
}

const VASE_ANG = 0.74 * Math.PI;   // the vase stands on the front rim of the nest, to the left
function drawHome(dt) {
  const c = ctx, H = home, p = S.pet, pa = H.pa;
  if (T - H.skyAt > 20 || !H.skyAt) { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; H.sky = skyAt(h); H.night = nightAt(h); H.skyAt = T || 0.01; }
  if (T - H.traderAt > 30 || !H.traderAt) { H.trader = traderToday(); ensureWish(); ensureLittleWish(); ensureGameAsk(); H.traderAt = T || 0.01; }
  trayFit(); bubbleRotate(home); nestMusic(dt); nestLife(dt); personaTick(dt); songTick(dt); pathTick(); touchTick(dt); roomsTick(H, dt);
  const roomOx = -H.roomX * VW; if (roomOx) { c.save(); c.translate(roomOx, 0); }   // rooms of the nest (4.3.7): the nest slides aside
  const nf = H.night, g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, H.sky[0]); g.addColorStop(1, H.sky[1]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (nf > 0.02) for (const s of H.stars) { c.fillStyle = 'rgba(255,250,235,' + (nf * (0.3 + 0.7 * Math.abs(Math.sin(T * s.sp + s.ph)))).toFixed(3) + ')'; c.beginPath(); c.arc(s.x * VW, s.y * VH, s.r, 0, TAU); c.fill(); }
  if (nf > 0.02 && S.sky.length) drawSkyKept(c, nf);
  for (let k = 0; k < 2; k++) { // aurora ribbons
    const base = topIn + 40 + k * 46, amp = 22, hgt = 90, hue = k ? 285 : 160, al = 0.1 + 0.16 * nf;
    const gr = c.createLinearGradient(0, base - amp, 0, base + hgt + amp); gr.addColorStop(0, hsl(hue, 90, 65, 0)); gr.addColorStop(0.35, hsl(hue, 90, 65, al)); gr.addColorStop(1, hsl(hue + 40, 90, 60, 0));
    c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.beginPath();
    for (let x = 0; x <= VW + 12; x += 12) { const y = base + Math.sin(x * 0.011 + T * 0.25 + k * 2) * amp + Math.sin(x * 0.027 - T * 0.18) * amp * 0.4; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    for (let x = VW + 12; x >= 0; x -= 12) c.lineTo(x, base + hgt + Math.sin(x * 0.014 + T * 0.2 + k) * amp);
    c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
  }
  const mx = VW * 0.8, my = topIn + 56;
  if (nf > 0.5) { glow(c, mx, my, 70, 220, 80, 80, 0.35); c.fillStyle = '#f2f0ff'; c.beginPath(); c.arc(mx, my, 20, 0, TAU); c.fill(); c.fillStyle = H.sky[0]; c.globalAlpha = 0.92; c.beginPath(); c.arc(mx + 9, my - 4, 17, 0, TAU); c.fill(); c.globalAlpha = 1; }
  else { glow(c, mx, my, 90, 40, 100, 75, 0.5); c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(mx, my, 16, 0, TAU); c.fill(); }
  for (const f of H.far) { const x = f.x * VW, y = topIn + 30 + f.y * (H.gy - topIn) + Math.sin(T * 0.5 + f.ph) * 4, s = 26 * f.s; c.fillStyle = 'rgba(20,14,50,.45)'; c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x, y + s * 1.5, x + s, y); c.closePath(); c.fill(); c.fillStyle = 'rgba(90,140,130,.5)'; c.beginPath(); c.ellipse(x, y, s, s * 0.22, 0, 0, TAU); c.fill(); }
  nestSkyBack(c, H);   // weather at the nest (4.3.5): the rainbow sits behind the isle
  const { cx, gy, rx, ry } = H, bs = H.baseS;
  drawBunting(c, H);   // a pennant for each form the family has (4.2.5)
  drawGift(c, H, T);   // December's gifts float in the sky, clear of the crowded nest
  // the trader's balloon drifts in the sky
  if (H.trader) { H.balloon = { x: VW * 0.17, y: topIn + 62, s: clamp(bs * 0.5, 56, 78) }; drawBalloon(c, H.balloon.x, H.balloon.y, H.balloon.s, T); } else H.balloon = null;
  // chime stones circle overhead
  const oy = gy - bs * 1.62; H.stonePos.length = 0;
  if (S.chimes > 0) for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 8; i++) { const a = T * 0.22 + i * TAU / 8, back = Math.sin(a) < 0; if (back !== (pass === 0)) continue; const sx = cx + Math.cos(a) * rx * 0.62, sy = oy + Math.sin(a) * 13, r = 9 + Math.sin(a) * 2; if (i < S.chimes) { drawStone(c, sx, sy, r, i, H.stoneLit[i], T); H.stonePos[i] = { x: sx, y: sy }; } else { c.strokeStyle = 'rgba(220,210,255,.22)'; c.lineWidth = 1; c.setLineDash([2, 3]); c.beginPath(); c.arc(sx, sy, r * 0.7, 0, TAU); c.stroke(); c.setLineDash([]); } }
  H.crestAt = null;   // the crest hangs in the top panel now, beside the level (4.3.12)
  // island
  let ig = c.createLinearGradient(0, gy, 0, gy + rx * 0.95); ig.addColorStop(0, '#54407a'); ig.addColorStop(1, '#1a1232'); c.fillStyle = ig;
  c.beginPath(); c.moveTo(cx - rx, gy); c.bezierCurveTo(cx - rx * 0.8, gy + rx * 0.5, cx - rx * 0.25, gy + rx * 0.5, cx - rx * 0.06, gy + rx * 0.92); c.bezierCurveTo(cx + rx * 0.1, gy + rx * 0.6, cx + rx * 0.75, gy + rx * 0.5, cx + rx, gy); c.closePath(); c.fill();
  for (const [dx, len, hue] of [[-0.55, 0.22, 170], [-0.2, 0.3, 285], [0.3, 0.26, 48], [0.62, 0.16, 170]]) { const x = cx + dx * rx, y0 = gy + rx * (0.36 - Math.abs(dx) * 0.2), y1 = y0 + len * rx; glow(c, x, y1 - 6, 22, hue, 100, 70, 0.4 + 0.2 * Math.sin(T * 1.5 + dx * 9)); c.fillStyle = hsl(hue, 80, 74, 0.9); c.beginPath(); c.moveTo(x - 6, y0); c.lineTo(x + 6, y0); c.lineTo(x, y1); c.closePath(); c.fill(); }
  ig = c.createRadialGradient(cx, gy - ry * 0.3, rx * 0.1, cx, gy, rx); ig.addColorStop(0, '#58a886'); ig.addColorStop(1, '#215552'); c.fillStyle = ig; c.beginPath(); c.ellipse(cx, gy, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(160,240,200,.45)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, gy, rx, ry, 0, Math.PI, TAU); c.stroke();
  drawSnowIsle(c, H); nestSkyGround(c, H);
  drawBuilds(c, H, T);
  // bunting: one flag for every banner found
  if (BIOMES.some(b => owns('decor:banner:' + b.id))) {
    const x0 = cx - rx * 0.74, x1 = cx + rx * 0.74, yb = gy - ry * 0.55, yt = gy - bs * 1.34, sag = bs * 0.26;
    c.lineCap = 'round'; c.strokeStyle = '#3d2a1c'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x0, yt); c.moveTo(x1, yb); c.lineTo(x1, yt); c.stroke();
    c.fillStyle = '#ffd766'; c.beginPath(); c.arc(x0, yt, 4, 0, TAU); c.arc(x1, yt, 4, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(240,230,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, yt); c.quadraticCurveTo(cx, yt + sag * 2, x1, yt); c.stroke();
    BIOMES.forEach((b, i) => { if (!owns('decor:banner:' + b.id)) return; const u = (i + 1) / 7, x = lerp(x0, x1, u), y = yt + sag * 2 * 2 * u * (1 - u); flagShape(c, x, y, bs * 0.15, b, Math.sin(T * 2 + i) * 0.1); });
  }
  H.lantPos = [];
  const lantern = i => { const b = BIOMES[i]; if (!owns('decor:lantern:' + b.id)) return; const a = lantAng(i) * D2R, x = cx + Math.cos(a) * rx * 0.95, y = gy + Math.sin(a) * ry * 0.92, hgt = bs * 0.5, dir = Math.cos(a) < 0 ? 1 : -1; c.lineCap = 'round'; c.strokeStyle = '#3d2a1c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - hgt); c.quadraticCurveTo(x, y - hgt - 8, x + dir * bs * 0.1, y - hgt - 6); c.stroke(); lanternShape(c, x + dir * bs * 0.1, y - hgt - 4 + Math.sin(T * 1.6 + i) * 1.2, bs * 0.13, b, T); H.lantPos[i] = { x: x + dir * bs * 0.05, y: y - hgt * 0.7 }; };
  const shroom = s => { const x = cx + Math.cos(s.a) * rx * 0.9, y = gy + Math.sin(s.a) * ry * 0.86, z = 13 * s.s; glow(c, x, y - z, z * 2.4, s.hue, 100, 68, 0.35 + 0.2 * Math.sin(T * 2 + s.ph)); if (s.kind === 'flower') { c.strokeStyle = '#2f6b4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - z * 1.3); c.stroke(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + T * 0.3; c.fillStyle = hsl(s.hue, 90, 78); c.beginPath(); c.arc(x + Math.cos(a) * z * 0.35, y - z * 1.3 + Math.sin(a) * z * 0.35, z * 0.26, 0, TAU); c.fill(); } c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(x, y - z * 1.3, z * 0.2, 0, TAU); c.fill(); } else { c.fillStyle = '#efe6d2'; c.fillRect(x - z * 0.14, y - z * 0.9, z * 0.28, z * 0.9); c.fillStyle = hsl(s.hue, 80, 66); c.beginPath(); c.arc(x, y - z * 0.85, z * 0.6, Math.PI, TAU); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - z * 0.2, y - z * 1.1, z * 0.1, 0, TAU); c.arc(x + z * 0.22, y - z * 1.0, z * 0.07, 0, TAU); c.fill(); } };
  for (const s of H.shrooms) if (Math.sin(s.a) < 0) shroom(s);
  for (let i = 0; i < 6; i++) if (Math.sin(lantAng(i) * D2R) < 0) lantern(i);
  // nest (back half)
  const ps = H.petS, nrx = bs * (0.72 + 0.025 * S.reg.built.length), nry = bs * 0.2, ny = gy + ry * 0.12;
  const nest = (a0, a1) => { c.lineCap = 'round'; c.strokeStyle = '#3d2a1c'; c.lineWidth = bs * 0.13; c.beginPath(); c.ellipse(cx, ny, nrx, nry, 0, a0, a1); c.stroke(); c.strokeStyle = '#7b5637'; c.lineWidth = bs * 0.085; c.beginPath(); c.ellipse(cx, ny, nrx, nry, 0, a0, a1); c.stroke(); c.strokeStyle = '#b08455'; c.lineWidth = 1.5; for (let a = a0 + 0.1; a < a1; a += 0.22) { const x = cx + Math.cos(a) * nrx, y = ny + Math.sin(a) * nry; c.beginPath(); c.moveTo(x - 5, y - 3); c.lineTo(x + 5, y + 3); c.stroke(); } };
  nest(Math.PI, TAU); drawNestPieces(c, cx, ny, nrx, nry, bs, false, T); drawSnowRim(c, H, ny, nrx, nry); drawKeeps(c, H, cx, ny, nrx, nry, bs);
  // pet animation
  pa.hopY += pa.hopV * dt; pa.hopV -= 900 * dt; if (pa.hopY <= 0) { if (pa.hopV < -60) pa.squash = 0.14; pa.hopY = 0; pa.hopV = 0; }
  pa.squash *= Math.pow(0.002, dt); pa.tilt = (pa.tilt || 0) * Math.pow(0.04, dt); pa.wiggle = Math.max(0, (pa.wiggle || 0) - dt); pa.moodT -= dt; H.chaseT = Math.max(0, (H.chaseT || 0) - dt); H.playT -= dt; H.boxT = Math.max(0, H.boxT - dt);
  const baseMood = p.asleep ? 'sleep' : (p.belly < 22 || p.joy < 22) ? 'sad' : 'idle', mood = pa.moodT > 0 && pa.mood ? pa.mood : baseMood;
  const ptr = H.ptr, look = H.toss ? { x: clamp((H.toss.x - cx) / 120, -1, 1), y: clamp((H.toss.y - (gy - ps * 0.5)) / 120, -1, 1) } : ptr ? { x: clamp((ptr.x - cx) / 120, -1, 1), y: clamp((ptr.y - (gy - ps * 0.5)) / 120, -1, 1) } : { x: Math.sin(T * 0.5) * 0.6, y: Math.sin(T * 0.37) * 0.3 };
  const ents = [], perched = [], lifted = [];
  if (ptr && !H.carry && ptr.hit && ptr.hit.k === 'lit' && ptr.moved < 8 && T - ptr.t0 > HOLD_TIME) startCarry(ptr.hit.id);
  if (ptr && !H.moving && ptr.hit && MOVE_NAME[ptr.hit.k] && ptr.moved < 8 && T - ptr.t0 > HOLD_TIME) startMove(ptr.hit);   // put things where you like (4.3.6)
  if (H.carry) drawPartyRings(c, H, bs);
  for (const f of H.lits) {
    if (f.room && roomAway(c, f, H, bs, dt, ents)) continue;   // off to a room of the nest
    if (H.carry && H.carry.id === f.l.id && ptr) { f.x = lerp(f.x, ptr.x, Math.min(1, dt * 18)); f.y = lerp(f.y, ptr.y + bs * 0.3, Math.min(1, dt * 18)); f.tx = f.x; f.ty = f.y; f.hop = bs * 0.1; f.moodT = 0.3; lifted.push({ y: f.y, draw: () => drawLittle(c, f, bs * 0.41, 'happy', clamp((cx - f.x) / 100, -1, 1)) }); continue; }
    if (!p.asleep) { lifeWith(f, H, bs, dt); welcomeWith(f, H, bs, dt); playWith(f, H, bs); offerWith(f, H, bs); } else bedWith(f, H, bs); towerWith(f, H, bs, dt);
    f.wt -= dt; if (f.wt <= 0) { f.wt = rnd(2, 6); f.tx = f.hx + rnd(-f.roam, f.roam); f.ty = f.hy + rnd(-f.roam, f.roam) * 0.3; }
    const dx = f.tx - f.x, dy = f.ty - f.y, far = Math.hypot(dx, dy), mv = far > 1.5; f.x += dx * Math.min(1, dt * 1.6); f.y += dy * Math.min(1, dt * 1.6);
    f.hop = far > 30 ? Math.min(40, far * 0.35) : mv && !p.asleep ? Math.abs(Math.sin(T * 9 + f.i)) * 5 : f.hop * 0.8;   // a long way, from a perch to the nest, is a leap
    if (H.boxT > 0 && !p.asleep) f.hop = Math.abs(Math.sin(T * 7 + f.i * 0.8)) * bs * (f.perch < 0 ? 0.09 : 0.05);   // dancing to the music box
    f.moodT = Math.max(0, (f.moodT || 0) - dt); f.squash = (f.squash || 0) * Math.pow(0.002, dt); if (f.trick && (f.trick.t += dt) >= TRICK_TIME) f.trick = null;
    f.eatT = Math.max(0, (f.eatT || 0) - dt);
    const e = { y: f.zy !== undefined ? f.zy : f.y, draw: () => drawLittle(c, f, bs * 0.37, f.eatT > 0 ? 'eat' : p.asleep || f.napT > 0 ? 'sleep' : H.boxT > 0 || f.moodT > 0 ? 'happy' : 'idle', clamp((cx - f.x) / 100, -1, 1)) };
    (f.perch >= 0 && far < 30 ? perched : ents).push(e);
  }
  const pose = touchPose(petPose(dt), dt);
  ents.push({ y: ny, draw: () => { const tilt = pa.tilt + pose.tilt + (pa.wiggle > 0 ? Math.sin(T * 26) * 0.07 * pa.wiggle : 0), sy = pose.sy || 1, dx = pose.dx || 0, pv = ny - (pose.pivot || 0); c.save(); if (tilt || pose.sx !== 1 || sy !== 1 || dx) { c.translate(cx + dx, pv); c.rotate(tilt); c.scale(pose.sx, sy); c.translate(-cx, -pv); } drawCreature(c, H.look, cx, ny + ps * 0.02, ps, T, { mood: pose.mood || mood, look: pose.look || look, squash: pa.squash + pose.squash, lift: pa.hopY + (pose.lift || 0), glow: 0.42 + (pose.glow || 0) }); c.restore(); } });
  const ee = elderEnt(c, H, dt), he = heirEnt(c, H), ne = nbDropEnt(c, H, dt); if (ee) ents.push(ee); if (he) ents.push(he); if (ne) ents.push(ne); nbGuestEnts(c, H, ents);
  // toys
  if (S.toys.ball) { const b = H.ball; b.x += b.vx * dt; if (b.x < 0.14) { b.x = 0.14; b.vx = Math.abs(b.vx); } if (b.x > 0.8) { b.x = 0.8; b.vx = -Math.abs(b.vx); } b.spin += b.vx * dt * 14; b.vx *= Math.pow(0.35, dt); b.hopY += b.hopV * dt; b.hopV -= 700 * dt; if (b.hopY <= 0) { b.hopY = 0; b.hopV = b.hopV < -90 ? -b.hopV * 0.5 : 0; } b.px = cx + b.x * rx; b.py = gy + ry * 0.84 * Math.sqrt(1 - b.x * b.x); ents.push({ y: b.py, draw: () => { c.fillStyle = 'rgba(8,4,20,.3)'; c.beginPath(); c.ellipse(b.px, b.py + 1, bs * 0.08, bs * 0.025, 0, 0, TAU); c.fill(); drawBall(c, b.px, b.py - bs * 0.085 - b.hopY, bs * 0.085, b.spin); } }); }
  if (S.toys.musicbox) { H.box = { x: cx - rx * 0.62, y: gy + ry * 0.5 }; ents.push({ y: H.box.y, draw: () => drawMusicBox(c, H.box.x, H.box.y, bs * 0.22, Math.min(1, H.boxT * 2), T) }); }
  nestSkyEnts(c, H, ents, bs);
  ents.sort((a, b) => a.y - b.y);
  let nestDone = false;
  for (const e of ents) { if (!nestDone && e.y > ny) { nest(0, Math.PI); drawNestPieces(c, cx, ny, nrx, nry, bs, true, T); drawPieceStars(c, cx, ny, nrx, nry, bs); drawVase(c, H, cx + Math.cos(VASE_ANG) * nrx, ny + Math.sin(VASE_ANG) * nry + bs * 0.03, bs * 0.2); nestDone = true; } e.draw(); }
  if (!nestDone) { nest(0, Math.PI); drawNestPieces(c, cx, ny, nrx, nry, bs, true, T); drawPieceStars(c, cx, ny, nrx, nry, bs); drawVase(c, H, cx + Math.cos(VASE_ANG) * nrx, ny + Math.sin(VASE_ANG) * nry + bs * 0.03, bs * 0.2); }
  for (const s of H.shrooms) if (Math.sin(s.a) >= 0) shroom(s);
  for (let i = 0; i < 6; i++) if (Math.sin(lantAng(i) * D2R) >= 0) lantern(i);
  // wind chimes hang from the front rim
  H.chimePos.length = 0;
  BIOMES.forEach((b, i) => { H.kick[i] = Math.max(0, H.kick[i] - dt * 0.7); if (!owns('decor:chime:' + b.id)) return; const dx = chimeDx(i), x = cx + dx * rx, y = gy + ry * Math.sqrt(1 - dx * dx) + 2; chimeShape(c, x, y, bs * 0.17, b, Math.sin(T * 1.7 + i * 1.3) * 0.07 + H.kick[i] * Math.sin(T * 13) * 0.3); H.chimePos[i] = { x, y: y + bs * 0.14 }; });
  // perches and the egg cradle float in front of the isle
  // a perch whose littles are all in the rooms is not drawn (4.3.12)
  H.perchDrawn = []; H.perches.forEach((P, k) => { if (!P.n || !H.lits.some(f => f.perch === k && !f.room)) return; H.perchDrawn.push(k); const bob = drawPerch(c, P.x, P.y, bs * (P.n > 1 ? 0.36 : 0.24), T, k * 1.7); for (const f of H.lits) if (f.perch === k) f.bob = bob; });
  if (S.eggs.length) drawCradle(c, H, T); else H.eggs = [];
  perched.sort((a, b) => a.y - b.y).forEach(e => e.draw()); drawMoving(c, H); drawFriendHearts(c, H, bs); drawCopy(c, H, bs, dt); drawOffer(c, H, bs); drawLittleWish(c, H, bs); drawGameAsk(c, H, bs); drawAdventureAsk(c, H, bs); lifted.forEach(e => e.draw());
  if (H.treat && H.treat.on) { const tr = H.treat, f = litAt(tr); if (f && tr.el !== 'frost') glow(c, f.x, f.y - bs * 0.2, bs * 0.34, EL_HUE[tr.el], 100, 72, 0.5); drawItem(c, { k: 'berry', el: tr.el }, tr.x, tr.y - 18, 64, 0); }
  if (H.boxT > 0 && Math.random() < dt * 3) parts.push({ x: H.box.x + rnd(-8, 8), y: H.box.y - bs * 0.2, vx: rnd(-14, 14), vy: -34, g: 0, life: 0, max: 1.3, kind: 'text', text: '♪', color: hsl(rnd(0, 360), 90, 80), size: 16 });
  for (const f of H.flies) { const x = cx + Math.sin(T * f.sx + f.ax) * rx * 1.05, y = gy - ps * 0.5 + Math.sin(T * f.sy + f.ay) * ps * 0.9; glow(c, x, y, 9, f.h, 100, 75, 0.5 + 0.4 * Math.sin(T * 3 + f.ax)); }
  drawWeather(c, H, dt); nestSkyFront(c, H, dt);
  // wants
  H.bubble = null;
  if (!p.asleep && pa.moodT <= 0) {
    const need = p.belly < 35 ? 'berry' : p.joy < 35 ? 'heart' : p.rest < 25 ? 'zz' : null, wish = need ? null : wishLive(), want = need || (wish ? 'wish' : null);
    if (want && bubbleTurn('wish', cx + ps * 0.42, gy - ps * 0.92)) { const bx = cx + ps * 0.62, by = gy - ps * 1.02 + Math.sin(T * 2) * 3; H.bubble = { x: bx, y: by }; if (wish) glow(c, bx, by, 40, 48, 100, 75, 0.25 + 0.12 * Math.sin(T * 3)); c.fillStyle = 'rgba(245,240,255,.95)'; c.beginPath(); c.arc(bx, by, 22, 0, TAU); c.fill(); c.beginPath(); c.arc(bx - 20, by + 22, 6, 0, TAU); c.fill(); c.beginPath(); c.arc(bx - 29, by + 33, 3.5, 0, TAU); c.fill(); if (wish) drawWishIcon(c, wish, bx, by); else if (want === 'berry') drawItem(c, { k: 'berry', el: 'ember' }, bx, by + 2, 62, 0); else if (want === 'heart') { c.fillStyle = '#ff6f9c'; const s = 7; c.beginPath(); c.moveTo(bx, by + s * 1.3); c.bezierCurveTo(bx - s * 2, by, bx - s * 0.8, by - s * 1.5, bx, by - s * 0.4); c.bezierCurveTo(bx + s * 0.8, by - s * 1.5, bx + s * 2, by, bx, by + s * 1.3); c.fill(); } else { c.fillStyle = '#5a6fc0'; c.font = '400 22px "Mystery Quest", fantasy'; c.textAlign = 'center'; c.fillText('zz', bx, by + 7); } }
  }
  drawGlints(c, H, bs);   // bubbles waiting their turn (4.3.12)
  drawPeek(c, H, bs, dt);   // a little in a room peeking in (4.3.12)
  drawToss(c, H, dt); drawGesture(c, H); drawTouch(c, H, dt);
  // thrown food
  for (let i = H.proj.length - 1; i >= 0; i--) { const f = H.proj[i]; f.t += dt / 0.45; const u = Math.min(1, f.t), m = petMouth(), x = lerp(f.x, m.x, u), y = lerp(f.y, m.y, u) - Math.sin(u * Math.PI) * 70; if (f.el === 'star') drawThing(c, 'star', x, y, 52, T); else drawItem(c, { k: 'berry', el: f.el }, x, y, 70, 0); if (u >= 1) { H.proj.splice(i, 1); eat(f.el); } }
  snapFrame(c, H, dt);
  if (p.asleep) { c.fillStyle = 'rgba(8,5,26,.42)'; c.fillRect(0, 0, VW, VH); H.zT -= dt; if (H.zT <= 0) { H.zT = 0.9; parts.push({ x: cx + ps * 0.35, y: gy - ps * 0.85, vx: 12, vy: -26, g: 0, life: 0, max: 2, kind: 'z', size: 18 }); } }
  drawDream(c, H);
  if (roomOx) c.restore(); drawRooms(c, dt);
}

/* ---------- one bubble at a time (4.3.12) ----------
   The Glimmerkin's bubble (a need or a wish), a little's wish, a game ask and an adventure ask take turns. Each one's
   draw asks for its turn; the others wait as a small glint over whoever is asking, which a tap answers like the
   bubble. A turn lasts BUBBLE_TURN seconds while another is waiting, and a bubble alone keeps the stage. */
const BUBBLE_TURN = 7, BUBBLE_ORDER = ['wish', 'lwish', 'game', 'adv'];
const bs8 = H => H.baseS * 0.13;
function bubbleTurn(k, x, y, id) { const H = home; (H.btAsk = H.btAsk || []).push({ k, x, y, id }); return H.btCur === k; }
function bubbleRotate(H) {
  const was = H.btAsk || []; H.btAsk = [];
  const ks = BUBBLE_ORDER.filter(k => was.some(a => a.k === k));
  if (!ks.length) { H.btCur = null; return; }
  if (!ks.includes(H.btCur)) { const i = BUBBLE_ORDER.indexOf(H.btCur); H.btCur = ks.find(k => BUBBLE_ORDER.indexOf(k) > i) || ks[0]; H.btAt = T; return; }
  if (ks.length > 1 && T - (H.btAt || 0) > BUBBLE_TURN) { H.btCur = ks[(ks.indexOf(H.btCur) + 1) % ks.length]; H.btAt = T; }
}
function drawGlints(c, H, bs) {
  H.glints = (H.btAsk || []).filter(a => a.k !== H.btCur);
  for (const g of H.glints) {
    const r = Math.max(7, bs * 0.06), y = g.y + Math.sin(T * 3 + g.x) * 2;
    glow(c, g.x, y, r * 2.4, 46, 100, 72, 0.3 + 0.12 * Math.sin(T * 4 + g.x));
    c.fillStyle = 'rgba(245,240,255,.95)'; c.beginPath(); c.arc(g.x, y, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,207,107,.9)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#f0a830'; starPath(c, g.x, y, r * 0.6, r * 0.27, 5, -Math.PI / 2); c.fill();
  }
}

/* ---------- littles in the nest: strokes and tricks ---------- */
const TRICK_TIME = 1.4;
const TRICKS = { ember: 'puffs a flame', tide: 'blows a bubble', stone: 'stamps the ground', bloom: 'bursts into flowers', gale: 'loops the loop', glow: 'lights up' };
function drawLittle(c, f, s, mood, lookX) {
  let x = f.x, y = f.y + (f.perch >= 0 ? f.bob || 0 : 0), lift = f.hop || 0; const tr = f.trick, u = tr ? tr.t / TRICK_TIME : 0, k = tr && tr.k;
  if (tr) {
    if (k === 'gale') { const a = u * TAU; x += Math.sin(a) * s * 0.6; lift += (1 - Math.cos(a)) * s * 0.6; }
    else if (k === 'stone') { lift += Math.sin(Math.min(1, u * 2.2) * Math.PI) * s * 0.9; if (u > 0.45 && !tr.boom) { tr.boom = true; f.squash = 0.2; burst(x, y, 14, 30, { v: 110, size: 3.5, up: 20 }); } }
    else lift += Math.sin(Math.min(1, u * 3) * Math.PI) * s * 0.2;
    if (k === 'glow') glow(c, x, y - s * 0.5 - lift, s * 2.2 * Math.sin(u * Math.PI), 50, 100, 75, 0.75);
  }
  drawCreature(c, f.L, x, y, s, T, { lift, mood: tr ? 'happy' : mood, squash: f.squash || 0, look: { x: lookX, y: 0 } });
  if (f.l.muck) drawMuck(c, f, x, y, s, lift);
  if (huffy(f.l.id)) drawHuff(c, x, y - lift, s);
  if (!tr) return;
  const mx = x + lookX * s * 0.2, my = y - lift - s * 0.42, a = Math.sin(Math.min(1, u * 1.3) * Math.PI);
  if (k === 'ember') flame(c, mx + lookX * s * 0.2, my - s * 0.05, s * 0.2 * a, T, 0);
  else if (k === 'tide') { const r = s * 0.06 + s * 0.3 * Math.min(1, u * 1.4), by = my - s * 0.1 - u * s * 0.8; c.save(); c.globalAlpha = u < 0.85 ? 0.85 : (1 - u) * 5.6; c.fillStyle = 'rgba(160,230,255,.28)'; c.strokeStyle = 'rgba(210,245,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.arc(mx, by, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(mx - r * 0.35, by - r * 0.35, r * 0.18, 0, TAU); c.fill(); c.restore(); if (u > 0.85 && !tr.pop) { tr.pop = true; burst(mx, by, 10, 195, { v: 70, size: 2.5, g: 0 }); } }
  else if (k === 'bloom' && !tr.pop) { tr.pop = true; burst(x, y - s * 0.6, 16, 110, { kind: 'star', v: 120, size: 5, life: 1 }); burst(x, y - s * 0.6, 10, 330, { kind: 'heart', v: 90, size: 4, life: 1 }); }
}
function litOf(id) { return home.lits.find(f => f.l.id === id); }
function strokeLittle(id) {
  const f = litOf(id), H = home; if (!f) return; f.moodT = 0.9; f.squash = 0.08; if (f.l.muck) rubClean(f);
  parts.push({ x: H.ptr ? H.ptr.x : f.x, y: (H.ptr ? H.ptr.y : f.y - H.baseS * 0.4) - 12, vx: rnd(-16, 16), vy: -55, g: 0, life: 0, max: 0.8, kind: 'heart', h: 340, size: 5 });
  if (H.strokes++ % 4 === 0) sfx('purr');
  makeUp(id);
}
/* Two quick taps: the little shows off the trick of its kind. A twin takes turns with its two. */
function littleTrick(id) {
  const f = litOf(id); if (!f || f.trick) return; const ks = kindsOf(f.l); f.tricks = (f.tricks || 0) + 1;
  const k = ks[(f.tricks - 1) % ks.length]; f.trick = { k, t: 0 }; sfx(k === 'stone' ? 'pick' : 'chirp');
  toast(f.l.name + ' ' + TRICKS[k] + '!', 1800);
}

/* Press and hold a little to pick it up. Put it down on the nest to take it on quests, anywhere else to rest. */
const HOLD_TIME = 0.45;
function partySpot(H, i) { const a = PARTY_ANG[i] * D2R; return { x: H.cx + Math.cos(a) * H.rx * 0.84, y: H.gy + Math.sin(a) * H.ry * 0.86 }; }
function startCarry(id) { const f = litOf(id); if (!f) return; home.carry = { id }; f.trick = null; sfx('pick'); toast('Put ' + f.l.name + ' on the nest to take it along, or on a perch to rest.', 2600); }
function drawPartyRings(c, H, bs) {
  for (let i = 0; i < 3; i++) { const { x, y } = partySpot(H, i), on = i < S.party.length; glow(c, x, y, bs * 0.32, 48, 100, 70, 0.3 + 0.15 * Math.sin(T * 4 + i)); c.strokeStyle = on ? 'rgba(255,207,107,.9)' : 'rgba(255,207,107,.6)'; c.lineWidth = 2; c.setLineDash(on ? [] : [4, 4]); c.beginPath(); c.ellipse(x, y, bs * 0.2, bs * 0.06, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
}
function onNest(H, pt) { const u = (pt.x - H.cx) / (H.rx * 1.02), v = (pt.y - H.gy - H.ry * 0.2) / (H.ry * 2.6); return u * u + v * v < 1; }
function dropLittle(q) {
  const H = home, id = H.carry.id, f = litOf(id), l = petById(id); H.carry = null; if (!f || !l) return;
  const pt = { x: q.x, y: q.y + H.baseS * 0.3 }, inP = S.party.includes(id);
  if (stackOn(f, q)) return;   // dropped on another little: it climbs on top
  if (Math.abs(q.x - H.cx) < H.petS * 0.5 && q.y > H.gy - H.petS * 1.2 && q.y < H.gy) {   // dropped on the Glimmerkin: a cuddle
    setMood('happy', 1.2); H.pa.hopV = 260; f.moodT = 1.2; burst(H.cx, H.gy - H.petS * 0.7, 12, 330, { kind: 'heart', v: 110, size: 5, life: 1 }); sfx('purr'); toast(l.name + ' and ' + S.pet.name + ' have a cuddle.'); layoutHome(); return;
  }
  if (onNest(H, pt)) {
    if (inP) { layoutHome(); return; }
    let msg = l.name + ' joins the party.';
    if (S.party.length >= 3) {   // the party is full: the nearest of the three goes to rest
      let best = 0, bd = 1e9; S.party.forEach((pid, i) => { const s = partySpot(H, i), d = Math.hypot(pt.x - s.x, pt.y - s.y); if (d < bd) { bd = d; best = i; } });
      const out = petById(S.party[best]); S.party[best] = id; msg = l.name + ' joins the party, and ' + (out ? out.name : 'one') + ' rests.';
    } else S.party.push(id);
    sfx('chirp'); burst(pt.x, pt.y - 20, 12, 48, { kind: 'star', v: 120, size: 5 }); toast(msg); layoutHome(); save(); return;
  }
  if (inP) { if (S.party.length <= 1) { toast('Someone has to come along.'); layoutHome(); return; } S.party.splice(S.party.indexOf(id), 1); toast(l.name + ' rests on a perch.'); save(); }
  layoutHome();
}

/* Toys: the party chases the bouncy ball and bumps it on, and everyone sways to the music box. */
function playWith(f, H, bs) {
  if (H.boxT > 0) { f.tx = f.hx + Math.sin(T * 3.5 + f.i) * bs * (f.perch < 0 ? 0.1 : 0.03); f.ty = f.hy; f.wt = 0.3; return; }
  if (!(H.chaseT > 0) || f.perch >= 0 || !S.toys.ball || H.ball.px === undefined) return;
  const b = H.ball, side = f.x < b.px ? -1 : 1; f.tx = b.px + side * bs * 0.16; f.ty = b.py - bs * 0.02; f.wt = 0.3; f.moodT = 0.4;
  if (Math.hypot(f.x - b.px, f.y - b.py) < bs * 0.24 && T - (f.kickAt || 0) > 1.1 && b.hopY <= 0 && H.kicks < 8) {
    f.kickAt = T; H.kicks++; b.vx = -side * rnd(0.35, 0.65); b.hopV = 170; H.chaseT = Math.max(H.chaseT, 1.6); sfx('pick');
  }
}

/* ---------- pet care ---------- */
function setMood(m, t) { home.pa.mood = m; home.pa.moodT = t; }
function gainXp(n) {
  const p = S.pet, before = petLevel(p.xp); p.xp += n; const after = petLevel(p.xp);
  if (after > before) {
    const s0 = stageOf(before), s1 = stageOf(after); let first = false; if (s1 >= 3 && !p.form) first = becomeMythic(p); home.look = petLook(p); layoutHome(); sfx('grow');
    burst(home.cx, home.gy - home.petS * 0.5, 30, 48, { kind: 'star', v: 170, size: 7, life: 1 });
    const grew = s1 >= 3 ? 'a Mythic ' + FORMS[p.form].name + ', with ' + FORMS[p.form].text : 'a ' + STAGES[s1];
    toast(s1 > s0 ? p.name + ' grew into ' + grew + '!' + (first ? ' New to the family: ' + FORM_DUST + ' stardust and a pennant for the nest.' : '') : p.name + ' reached bond level ' + after + '.', s1 >= 3 && s1 > s0 ? 5200 : 3600);
    if (s1 >= 3) { checkHeir(true); if (checkCrest()) setTimeout(tellCrest, 1200); if (checkCircle()) setTimeout(tellCircle, 1300); } else if (aheadDue()) setTimeout(tellAhead, 1200);
    return s1 > s0 ? p.name + ' grew into ' + grew + '.' : p.name + ' reached bond level ' + after + '.';
  }
  return null;
}
function play(joy) { const p = S.pet, H = home; if (p.asleep) return; setMood('happy', 1); if (H.playT <= 0) { H.playT = 25; p.joy = clamp(p.joy + joy, 0, 100); updateHud(); } }
function strokePet() {
  const p = S.pet, H = home; if (p.asleep) return;
  if (p.joy < 100) gainXp(0.12); p.joy = clamp(p.joy + 1.3, 0, 100); setMood('happy', 0.9); H.strokes++;
  parts.push({ x: H.ptr ? H.ptr.x : H.cx, y: (H.ptr ? H.ptr.y : H.gy - H.petS) - 14, vx: rnd(-20, 20), vy: -60, g: 0, life: 0, max: 0.9, kind: 'heart', h: 340, size: 6 });
  const fav = spotStroke(H.ptr ? spotAt(H.ptr) : 'head');
  praiseTrick(); if (H.strokes % 4 === 0) sfx('purr'); touched = true; wishEvent('cuddle'); if (fav) wishEvent('cuddle'); updateHud();   // the favourite spot counts double
}
function strokeEgg(i) {
  const e = S.eggs[i]; if (!e) return; e.warm = (e.warm || 0) + 8; const eg = home.eggs[i];
  if (eg) burst(eg.x, eg.y - 10, 3, e.hue, { v: 50, size: 3 }); if (home.strokes++ % 3 === 0) sfx('pick');
  if (e.warm >= 100) hatch(i);
}
function hatch(i) {
  const e = S.eggs.splice(i, 1)[0], r = RNG(e.seed || 1), all = Object.keys(KINDS), have = new Set(S.littles.map(l => l.kind)), unseen = all.filter(k => !have.has(k));
  const kind = e.kinds ? e.kinds[0] : unseen.length ? r.pick(unseen) : r.pick(all), kind2 = e.kinds ? e.kinds[1] || null : e.twin ? r.pick(all.filter(k => k !== kind)) : null;   // a friends' egg hatches their kinds
  const l = newLittle(kind, r, kind2), rareP = rareHatch(l); if (e.pair) l.pair = e.pair; S.littles.push(l); if (S.party.length < 3) S.party.push(l.id);
  kindsOf(l).forEach(k => { S.j.kinds[k] = true; }); if (kind2) S.j.twins = (S.j.twins || 0) + 1;
  const eg = home.eggs[i]; if (eg) burst(eg.x, eg.y - 20, e.twin ? 60 : 36, e.hue, { kind: 'star', v: 190, size: 7, life: 1 });
  sfx('grow'); rebuildHome(); gainXp(e.twin ? 12 : 5); save(); updateHud();
  openSheet('<h2>' + (kind2 ? 'A twin hatched' : 'The egg hatched') + '</h2><div class="card"><canvas data-ic="little:' + l.id + '" data-size="84"></canvas><div class="tx"><strong>' + esc(l.name) + '</strong><small>' + esc(kindLabel(l)) + (kind2 ? ' little, with both skills' : ' little') + '</small><small>' + esc(skillLine(l)) + '</small></div></div><p>' + esc(l.name) + ' is ' + personaWord(l) + ': ' + esc(PERSONAS[persona(l)].text.charAt(0).toLowerCase() + PERSONAS[persona(l)].text.slice(1)) + '</p>' + rareP + (e.from ? '<p>Born to friends ' + esc(e.from.join(' and ')) + '.</p>' : '') + '<p class="dim">' + (S.party.includes(l.id) ? esc(l.name) + ' has joined your party.' : 'Your party is full. Swap ' + esc(l.name) + ' in from Littles.') + '</p><div class="btns"><button class="btn main" data-do="ok">Welcome, ' + esc(l.name) + '</button></div>', { ok: closeSheet });
}
function eat(elm) {
  const p = S.pet, m = petMouth();
  if (elm === 'star') {
    p.belly = clamp(p.belly + 25, 0, 100); p.joy = clamp(p.joy + 10, 0, 100); S.j.star = (S.j.star || 0) + 1;
    const left = Object.keys(MARKS).filter(k => !p.marks.includes(k));
    for (let i = 0; i < 6; i++) burst(m.x, m.y - 10, 10, i * 60, { kind: 'star', v: 200, size: 6, life: 1.2 });
    if (left.length) { const k = left[Math.floor(Math.random() * left.length)]; p.marks.push(k); toast(p.name + ' shivers, glows, and now has ' + MARKS[k] + '.' + (left.length === 1 ? ' That is every mark. From now on a starfruit can go to a little: open Littles and tap one.' : ''), 5200); } else toast(p.name + ' glows from nose to tail. A starfruit can go to a little instead: open Littles and tap one.', 4600);
    sfx('grow'); setMood('happy', 1.6); home.pa.hopV = 320; home.look = petLook(p); gainXp(left.length ? 4 : 15);
  } else if (elm === 'frost') {   // a winter berry: no change of colour, and no part in the Mythic form
    p.belly = clamp(p.belly + 15, 0, 100); p.joy = clamp(p.joy + 8, 0, 100); S.j.frost = (S.j.frost || 0) + 1;
    burst(m.x, m.y - 10, 18, 200, { kind: 'star', v: 140, size: 5, life: 1 }); sfx('tinkle'); setMood('happy', 1.2); home.pa.squash = 0.12; gainXp(1);
    toast(p.name + ' shivers happily. Frosty!', 2600);
  } else {
    p.belly = clamp(p.belly + 18, 0, 100); p.joy = clamp(p.joy + 3, 0, 100);
    for (const k in p.diet) p.diet[k] *= 0.88; p.diet[elm] = (p.diet[elm] || 0) + 1; p.ate[elm] = (p.ate[elm] || 0) + 1;
    burst(m.x, m.y, 10, EL_HUE[elm], { v: 80, size: 3.5 }); sfx('chomp'); setMood('eat', 0.7);
    const was = home.look.feats.join(); home.look = petLook(p); gainXp(1); wishEvent('eat', elm); if (shiftReady()) setTimeout(tellShift, 900);
    if (home.look.feats.join() !== was && home.look.feats.length) toast(p.name + ' is taking on a ' + KINDS[home.look.feats[0]].label + ' glow.');
  }
  save(); updateHud(); if (!ui.tray.hidden) buildTray();
}
function feed(elm, btn) {
  const p = S.pet; if (p.asleep) { toast(p.name + ' is asleep. Wake it first.'); return; }
  if (!(S.pantry[elm] > 0)) return;
  if (p.belly >= 97 && elm !== 'star') { toast(p.name + ' is full.'); sfx('no'); return; }
  S.pantry[elm]--; const a = app.getBoundingClientRect(), b = btn.getBoundingClientRect();
  home.proj.push({ x: b.left - a.left + b.width / 2, y: b.top - a.top, el: elm, t: 0 }); buildTray();
}
function buildTray() {
  const foods = ELS.concat(S.pantry.star > 0 ? ['star'] : [], S.pantry.frost > 0 ? ['frost'] : []), total = foods.reduce((n, k) => n + (S.pantry[k] || 0), 0);
  ui.tray.innerHTML = '<p>' + (total ? 'Tap a berry to feed ' + esc(S.pet.name) + '. What it eats changes its colours.' + (unlocked('treats') ? ' Drag one to a little for a treat.' : '') + ' Flick one upwards for a game of catch.' : 'The pantry is empty. Berries grow in every world you visit.') + '</p><div class="foods">' + foods.map(k => '<button class="food" data-food="' + k + '" aria-label="' + (k === 'star' ? 'Starfruit' : k === 'frost' ? FROST.name : BERRY[k]) + ', ' + (S.pantry[k] || 0) + ' left"' + (S.pantry[k] > 0 ? '' : ' disabled') + '><canvas data-ic="' + (k === 'star' ? 'thing:star' : 'berry:' + k) + '" data-size="30"></canvas>' + (S.pantry[k] || 0) + '</button>').join('') + '</div>' + (potOpen() ? '<div class="btns"><button class="btn" data-pot="1">Cooking pot</button></div>' : '');
  paintIcons(ui.tray);
}
ui.tray.addEventListener('click', e => { if (e.target.closest('[data-pot]')) { unlockAudio(); ui.tray.hidden = true; openPot(); return; } const b = e.target.closest('[data-food]'); if (Date.now() - (home.treatAt || 0) < 500) return;   // the end of a drag, not a tap
  if (b && !b.disabled) { unlockAudio(); feed(b.dataset.food, b); } });
/* Treats: a berry dragged from the pantry onto a little. Its own kind's berry is its favourite. */
const TREATS_A_DAY = 3;
function litAt(pt) { for (const f of home.lits) if (!f.room && Math.hypot(pt.x - f.x, pt.y - (f.y - home.baseS * 0.2)) < home.baseS * 0.3) return f; return null; }
ui.tray.addEventListener('pointerdown', e => { const b = e.target.closest('[data-food]'); if (!b || b.disabled || b.dataset.food === 'star') return; const r = cv.getBoundingClientRect(); home.treat = { el: b.dataset.food, btn: b, x0: e.clientX, y0: e.clientY, x: e.clientX - r.left, y: e.clientY - r.top, on: false, id: e.pointerId, hist: [] }; });
document.addEventListener('pointermove', e => { const tr = home.treat; if (!tr || e.pointerId !== tr.id) return; const r = cv.getBoundingClientRect(); tr.x = e.clientX - r.left; tr.y = e.clientY - r.top; tr.hist.push({ x: tr.x, y: tr.y, t: e.timeStamp }); if (tr.hist.length > 6) tr.hist.shift(); if (!tr.on && Math.hypot(e.clientX - tr.x0, e.clientY - tr.y0) > 12) tr.on = true; });
const treatUp = e => {
  const tr = home.treat; if (!tr || e.pointerId !== tr.id) return; home.treat = null; if (!tr.on) return; home.treatAt = Date.now();
  if (e.type !== 'pointerup') return;
  // Let go on a little: a treat, however fast the drag. Otherwise a flick upwards is a game of catch, and a berry let go on the Glimmerkin is eaten.
  const f = unlocked('treats') && tr.el !== 'frost' && litAt(tr); if (f) { giveTreat(f.l.id, tr.el); return; }
  const fl = flickOf(tr, e.timeStamp); if (fl) { tossBerry(tr.el, tr.x, tr.y, fl.vx, fl.vy); return; }
  if (Math.abs(tr.x - home.cx) < home.petS * 0.58 && tr.y > home.gy - home.petS * 1.25 && tr.y < home.gy + home.petS * 0.12) feed(tr.el, tr.btn);
};
document.addEventListener('pointerup', treatUp); document.addEventListener('pointercancel', treatUp);
function giveTreat(id, el) {
  const l = petById(id), f = litOf(id), day = localDay(); if (!l || !(S.pantry[el] > 0)) return;
  if (l.treats && l.treats.day === day && l.treats.n >= TREATS_A_DAY) { toast(l.name + ' has had ' + TREATS_A_DAY + ' treats today. More tomorrow.'); sfx('no'); return; }
  S.pantry[el]--; l.treats = { day, n: (l.treats && l.treats.day === day ? l.treats.n : 0) + 1 };
  const fav = kindsOf(l).includes(el), xp = fav ? 3 : 1, b = littleLevel(l.xp || 0), m0 = maxSparks(l); l.xp = (l.xp || 0) + xp; credit(l, 'h', xp); const a = littleLevel(l.xp);
  if (f) { f.eatT = 0.7; f.moodT = 1.6; f.squash = 0.1; burst(f.x, f.y - home.baseS * 0.25, fav ? 18 : 8, EL_HUE[el], { kind: fav ? 'star' : 'dot', v: 100, size: 4 }); }
  sfx('chomp'); setTimeout(() => sfx('chirp'), 300);
  if (a >= GROWN_AT && b < GROWN_AT && f) { f.L = lookOf(l); burst(f.x, f.y - home.baseS * 0.3, 30, 48, { kind: 'star', v: 170, size: 6, life: 1 }); sfx('grow'); }
  toast(a > b ? l.name + ' reached level ' + a + (maxSparks(l) > m0 ? ' and now carries one more spark.' : '.') + grownLine(l, b, a) : fav ? (/^[AEIOU]/.test(BERRY[el]) ? 'An ' : 'A ') + BERRY[el] + ', ' + l.name + '\'s favourite! It gains ' + xp + ' experience.' : l.name + ' munches the ' + BERRY[el] + ' and gains ' + xp + ' experience.', 3200);
  const m = littleWishEvent('treat', [id], el); if (m) setTimeout(() => toast(m, 3600), 1600);
  save(); if (!ui.tray.hidden) buildTray();
}
/* A small heart floats between friends who sit together. */
function drawFriendHearts(c, H, bs) {
  const L = H.lits; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (!areFriends(a.l.id, b.l.id) || Math.hypot(a.x - b.x, a.y - b.y) > bs * 0.5) continue;
    const x = (a.x + b.x) / 2, y = Math.min(a.y, b.y) - bs * 0.48 + Math.sin(T * 2 + i) * 2, s = bs * 0.04; c.fillStyle = '#ff8fb3'; c.globalAlpha = 0.9;
    c.beginPath(); c.moveTo(x, y + s * 1.3); c.bezierCurveTo(x - s * 2, y, x - s * 0.8, y - s * 1.5, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.8, y - s * 1.5, x + s * 2, y, x, y + s * 1.3); c.fill(); c.globalAlpha = 1;
  }
}

/* ---------- HUD + bar ---------- */
function updateHud() {
  const p = S.pet, L = petLevel(p.xp), lo = L > 1 ? petNeed(L - 1) : 0, hi = petNeed(L);
  $('#petname').textContent = p.name; $('#stage-tag').textContent = (S.gen > 1 ? 'Gen ' + S.gen + ' · ' : '') + (stageOf(L) >= 3 && p.form ? FORMS[p.form].name : STAGES[stageOf(L)]) + ' · Lv ' + L; $('#wallet').textContent = '✦ ' + S.dust;
  $('#bond b').style.width = clamp((p.xp - lo) / (hi - lo) * 100, 0, 100) + '%';
  for (const m of ['belly', 'joy', 'rest']) { const k = document.querySelector('.meter[data-m="' + m + '"]'), v = Math.round(p[m]); k.querySelector('b').style.width = v + '%'; k.querySelector('em').textContent = v; k.classList.toggle('low', v < 30); }
  $('#btn-crest').hidden = !hasCrest();
  $('#sleep-label').textContent = p.asleep ? 'Wake' : 'Sleep'; document.querySelector('[data-act="sleep"]').classList.toggle('on', p.asleep);
  soundButton();
}
function setSceneUI() {
  const b = scene === 'bonus', g = scene === 'garden', v = scene === 'village', q = scene === 'quest' || b || g || v; ui.hudHome.hidden = q; ui.hudQuest.hidden = !q; ui.barHome.hidden = q; ui.barQuest.hidden = !q || b || g || v; ui.barBonus.hidden = !b; ui.barGarden.hidden = !g; ui.barVillage.hidden = !v; ui.tray.hidden = true;
  home.room = 0; home.roomX = 0; home.roomPtr = null; parts.length = 0; measure();
}
ui.barHome.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; unlockAudio(); const a = b.dataset.act, p = S.pet;
  if ((a === 'feed' || a === 'sleep') && home.room) roomGo(0);   // feeding and sleeping happen in the nest
  if (a === 'feed') { if (ui.tray.hidden) { buildTray(); ui.tray.hidden = false; } else ui.tray.hidden = true; }
  else if (a === 'sleep') { p.asleep = !p.asleep; ui.tray.hidden = true; sfx(p.asleep ? 'purr' : 'chirp'); toast(p.asleep ? p.name + ' curls up. Rest returns fast while it sleeps.' : p.name + ' is awake.'); save(); updateHud(); }
  else if (a === 'littles') { ui.tray.hidden = true; openLittles(); }
  else if (a === 'quest') { ui.tray.hidden = true; openQuestSheet(); }
});
/* Sound on or off, from any screen: the button floats above the HUD and any open sheet. Off silences at once. */
function soundButton() { const b = $('#btn-sound'), on = !S || S.sound !== false; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Sound on: tap to turn it off' : 'Sound off: tap to turn it on'; }
function toggleSound() {
  if (!S) return; S.sound = !S.sound;
  if (S.sound) { unlockAudio(); setTimeout(() => sfx('chirp'), 60); } else if (AC && AC.state === 'running') { try { AC.suspend(); } catch (e) { } }
  soundButton(); toast(S.sound ? 'Sound on' : 'Sound off', 1400); save();
}
$('#btn-sound').addEventListener('click', toggleSound);
$('#btn-crest').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; sfx('chirp'); openCrest(false); });
$('#btn-journal').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; openJournal(); });
$('#guest').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; openGuest(); });
/* How it works: the tips in six topics, one open at a time (the first to begin with). */
const HELP_TOPICS = [['Looking after your Glimmerkin', ['Care', 'It changes', 'Tricks', 'Fingertip play', 'Mood matters', 'Wishes']], ['Quests', ['Quest', 'World rules', 'Together', 'Tools', 'Trials', 'Things that move', 'Two ways out', 'Weather', 'Wild worlds', 'The journey', 'Picnic basket']], ['Littles', ['Littles', 'Charms', 'Choosing an egg', 'Little games']], ['The nest', ['The nest', 'Rooms of the nest', 'The cooking pot', 'Sets', 'Big builds', 'Pictures']], ['Out and about', ['The garden', 'Glimmer village', 'The glooms\' cottage', 'Evenings at the fire', 'The Saturday fair', 'Village builds']], ['Collecting', ['The trader', 'Requests', 'Dressing up']]];
function openHelp() {
  const tips = ('<li><b>Care.</b> Stroke your Glimmerkin with a finger to raise Joy. Its head, cheeks and tummy each feel different, and one of them is its favourite spot each day. Feed it berries for Belly, or flick one up from Feed for it to catch. Let it sleep for Rest.</li><li><b>It changes.</b> What it eats shifts its colours and features, and it grows through four forms as your bond deepens. The berries it eats and the worlds it visits decide which of six Mythic forms it becomes. Once the family has had all six, any Glimmerkin can become a seventh, the Prismheart, by eating every kind of berry evenly and visiting every world type. Three more are only learnt: Moonwhisker on quests at night, Stormmane in worlds with weather and Hearthkeeper on quests with friends in the party. All ten make circle one. Each form new to the family brings 40 stardust and a pennant on the bunting over the nest, and the hall of forms on the wall of the sleeping nook shows who first brought each one home. Once Mythic, it keeps learning the other forms: twelve of a form\'s berries and three visits to its world type, counted since its last new form, teach it that form. Tap its stage in the top panel for the form compass: which form it leans towards, what it is learning, which form to wear, and the forms the family has. Before it is a Mythic, each portal in Where to? says which form its world pulls towards. A starfruit leaves a mark for good.</li><li><b>Quest.</b> Portals lead to worlds that are never the same twice. Find the star shards, wake the far portal, step through. Sparks your littles have not spent shine on as stardust when you go through.</li><li><b>Tricks.</b> Draw a circle, a zigzag, or a swipe up or down on the sky near your Glimmerkin and it tries a trick. Stroke it straight after to praise it. A heart, a star, a spiral or a swipe across teach four more. Five praised tries and it knows that trick for good.</li><li><b>Fingertip play.</b> Hold a finger on your Glimmerkin for a hug, and pull to stretch it. Tap its nose twice for a boop, and scribble quickly on its tummy to tickle it. Hold the sky and move your finger for a light it chases. Tap a beat on the sky and it chirps it back. Shake your phone for a snow globe, or use two fingers to puff it up or curl it up.</li><li><b>Littles.</b> Tap anything in your way and send a little. Each has a skill and a few sparks to spend. Tap loot to send one to fetch it. Each gloom fears one kind of little and scares another: a little who is scared will not go near it. A boss swipes back at the little it eyes, who sits out the next strike. In the nest, press and hold a little to carry it: onto the nest to take it along, onto a perch to rest, onto another little\'s head to build a tower.</li><li><b>World rules.</b> From your third quest on, each world type has a rule of its own, like the tides of Tidehollow. Tap the rule\'s name at the top of a quest to read it.</li><li><b>Together.</b> Some blockers need two littles at once: Ember and Tide make steam, Stone and Bloom uproot, Gale and Glow shatter. A twin with both kinds can do it alone.</li><li><b>Tools.</b> Bridge seeds, moon keys and scare-bells appear as a choice when you tap the thing they work on. Tap a little during a quest to use a spark lantern. A tool that would help right now glows in the bag at the top. Some worlds hide a treasure vault in a wall: open it with the tool its badge shows, for stardust and two rare finds. A sunken chest or a dark cave takes two things, one after the other: work out which comes first. A chime door opens to a tune played back on your chime stones, and a starfruit shrine fills every little with sparks. A banner you own can call a portal to its world type from Where to? Now and then Where to? offers a locked world, which needs a tool you carry to get through: it is set aside for you when you go.</li><li><b>The glooms\' cottage.</b> After the last chapter of the story of the glooms, the glooms you calmed move into a cottage at the front of Glimmer village. Tap one to hear where you met it, or the cottage to see every kind.</li><li><b>Evenings at the fire.</b> From five until ten in the evening, tap a beat on open ground in Glimmer village and the elders and littles sing along. Eight steady taps or more make a proper song, and the first each evening lifts Joy by 10.</li><li><b>The Saturday fair.</b> On Saturdays and Sundays, Glimmer village has a fair with one contest: the best-dressed Glimmerkin, a little-games contest and the flower show, a weekend each in turn. For the flower show, choose three blooms from the garden for the weekend\'s theme: they stay where they grow. Tap the tent or press Fair to enter once. Every entry gets a rosette: red for first, blue for second, yellow for third and green for taking part, each with stardust.</li><li><b>Village builds.</b> In Glimmer village, press Builds to buy the well, the bakery, the workshop and the bandstand with stardust. Tap one in the village to use it: a drink for Rest and a tune for Joy each day, a tool each week, and treats from the bakery.</li><li><b>Rooms of the nest.</b> After sixteen quests, tap The store or The sleeping nook at the top of the nest, or swipe from either towards the middle. The store has a jar for each berry, the cooking pot\'s treats and a shelf for ten keepsakes more than the nest\'s rim holds. Littles nap in the nook\'s hammocks: tap one to rock it. Swipe sideways in a room to go back.</li><li><b>The cooking pot.</b> After fifteen quests, open Feed and press Cooking pot. Three berries make a treat when they match a recipe, and mush when they do not. You know Glowdrop jelly; each world type hides another recipe, found after a quest there or by cooking the right three berries. Some treats fill Joy, Belly or Rest at once, and some help on the next quest.</li><li><b>Trials.</b> After eight quests, some worlds have a stone arch in a wall with a trial behind it. In Stonesong it is the rune lock: walk onto the carved stones to read their clues, then set three runes in the right order. In Emberfall it is the potion pot: pick three berries that blend to the colour in the steam, and they are used up only when the mix is right. In Gloamglass, turn mirrors to light a crystal; in Tidehollow, pour water between pools to measure an amount; in Cloudspire, step back the wind\'s tune; in Mossroot, push boulders onto plates. You have three tries, and each one shows what was right. A won trial gives a badge, stardust and a rare seed for the garden, and ten won trials earn the trial cape. A failed one only seals the arch for that world: nothing else is lost.</li><li><b>Things that move.</b> After ten quests, some glooms walk a short beat: slip past while one is away, or send a little. A boulder may roll across the way between two holes in the walls; it never rolls onto your Glimmerkin, so wait for it to pass. A lost little may be waiting: find it, and bring it through the portal for ' + LOST_DUST + ' stardust.</li><li><b>Two ways out.</b> After twelve quests, some worlds have a quick portal near the start as well as the far one. Both wake with the star shards; the far one doubles the bright finish.</li><li><b>Weather.</b> After fourteen quests, some worlds have weather, named beside their rule. Rain fills a dry hollow into a new path, fog hides all but a few steps around you, and wind now and then pushes your Glimmerkin a step. None of it is ever needed to finish.</li><li><b>Wild worlds.</b> From the third region of a journey, one portal leads to a world bigger than the screen. The view follows your Glimmerkin, the small map at the top shows the whole world, and a fire to rest by gives each little that is low a spark back, once.</li><li><b>Big builds.</b> The journey has three big builds to save stardust for: a mooring post (the trader calls every day), an observatory (Where to? says which portals hide a vault or a secret door) and a lantern tower (an extra spark for every little).</li><li><b>Choosing an egg.</b> From your fifth quest, open Littles and tap an egg to choose what hatches: 6 berries of one kind for that kind, or 6 of each of two kinds for a twin.</li><li><b>Picnic basket.</b> From your fifth quest, pack up to three berries in Where to? before you go. In the world, tap a little in the bar to give it one: two sparks for its own kind\'s berry, one for any other. Whatever is left comes home.</li><li><b>Requests.</b> After four quests, friends of the nest pin up three requests a day on the requests board, in Where to? Give them berries, stardust, tools, eggs or whatever they ask for, and earn favours to spend there.</li><li><b>Little games.</b> Once a day a little asks to play a game of its own: tap the bubble beside it. It earns stardust. To play at any other time, just for fun, open Little games in the journal, or tap a little under Littles and play its game.</li><li><b>Charms.</b> Open Littles and tap one to give it a charm. An ember ring makes its wearer brave enough to face a gloom that scares its kind.</li><li><b>Sets.</b> A full set of a world type\'s decorations, its lantern, banner and wind chime, gives every little an extra spark there.</li><li><b>Wishes.</b> A glowing thought bubble shows what your Glimmerkin wishes for. Tap it to see. Granting a wish deepens your bond. One little a day has a small wish of its own too. Littles who finish five quests together become friends.</li><li><b>Mood matters.</b> Joy of 60 or more gives every little an extra spark. Belly of 60 or more lets you Rally once per quest, and brings home one extra berry of that world\'s kind when the quest is won. A notch on the Joy and Belly meters marks 60. Each quest takes 25 Rest: when your Glimmerkin is too tired, Where to? can put it to bed, and choosing a portal wakes it once it has rested enough.</li><li><b>The nest.</b> The nest has weather a couple of hours at a time, following the season: rain, snow in winter, wind and a rainbow after rain. Eggs hatch when rubbed warm. Decorations, toys and chime stones you find appear here. Press and hold a keepsake, a lantern or a wind chime to move it, and it stays where you let go. Three map pieces open a rare portal.</li><li><b>The journey.</b> Six regions open one after another, starting in Mossroot, then in an order your Glimmerkin\'s journey has all to itself. In each, three errands in its world type open its heart: find a lost little, gather berries, wake sleeping flowers or carry a keepsake home, in an order all your own. Beat the boss there to open the next region. Each region beaten lets you build a new piece of the nest with stardust. Open it from Where to?</li><li><b>The garden.</b> After seven quests a garden of your own opens in Where to? Plant seeds in its soil and tend each flower with a little of its kind. Flowers grow while you are away, and nothing ever wilts. Two different flowers in bloom side by side cross and make a new seed: there are 21 flowers for the flower book. Lilies, the flowers with Glow in them, open only after dark. A flower you pick stands in the vase on the rim of the nest for a day. The trader sometimes carries a bench, a lantern post, a bird bath or stepping stones to set down in the garden. Six hidden places wait to be found behind brambles, vines, a stone door and more, and the Map shows where to look. A gate at the far end leads on to a new quarter of the garden for each region of the journey, once that region\'s heart is beaten. Walk up to the pond with a Tide little and once a day it dives for something that sank, and a frog family grows there over the days. Every few hours a rain shower waters every bed that needs tending, and afterwards a rainbow ends over a hidden place you have not found yet.</li><li><b>Dressing up.</b> After two quests a wardrobe opens, with a knitted scarf to start. Open the journal and press Wardrobe to dress your Glimmerkin, or the elder: one thing on the head, one at the neck and one on the face. The trader sometimes carries more, and each season brings its own: a bobble hat in winter, a sou\'wester in spring, a sun hat and star sunglasses in summer, an acorn cap in autumn. The last December gift holds a paper crown, and a ghost sheet turns up in Halloween week. Dressing up changes nothing else.</li><li><b>Pictures.</b> Open the journal and press Take a picture: everyone poses. Your pictures are kept in the journal, with the pictures littles send from their adventures. To keep one on your phone, press Save to Photos and then Save Image on an iPhone, or Save picture elsewhere, which puts it in Downloads.</li><li><b>The trader.</b> On some days a balloon drifts by. Tap it to spend stardust.</li>').match(/<li>[\s\S]*?<\/li>/g) || [], lead = t => { const m = t.match(/^<li><b>([^<]*?)\.?<\/b>/); return m ? m[1] : ''; };
  const groups = HELP_TOPICS.map(([name, leads]) => [name, tips.filter(t => leads.includes(lead(t)))]); const left = tips.filter(t => !HELP_TOPICS.some(([, ls]) => ls.includes(lead(t)))); if (left.length) groups[groups.length - 1][1].push(...left);
  openSheet('<h2>How it works</h2><p class="dim">Pick a topic.</p>' + groups.filter(g => g[1].length).map(([name, list], i) => '<div class="acc' + (i ? '' : ' open') + '"><button class="wrow" data-do="topic" aria-expanded="' + !i + '"><span class="tx"><strong>' + esc(name) + '</strong><small>' + list.map(lead).join(', ') + '</small></span><span class="chev" aria-hidden="true">' + (i ? '⌄' : '⌃') + '</span></button><ul class="plain"' + (i ? ' hidden' : '') + '>' + list.join('') + '</ul></div>').join('') + '<p class="dim">' + saveNote() + '</p>' + (canHomescreen() ? '<button class="card" data-do="home" style="margin-top:12px"><canvas data-ic="phone" data-size="44"></canvas><span class="tx"><strong>Add to home screen</strong><small>Open Glimmerkin with one tap, full screen.</small></span></button>' : '') + (motionNeedsAsk() && !home.motionOn ? '<button class="card" data-do="motion" style="margin-top:12px"><canvas data-ic="phone" data-size="44"></canvas><span class="tx"><strong>Shake to play</strong><small>Let the game feel your phone move, so a shake swirls the nest.</small></span></button>' : '') + '<div class="btns"><button class="btn main" data-do="ok">Got it</button><button class="btn" data-do="news">What\'s new</button><button class="btn" data-do="copy">Keep a copy</button>' + (APP ? '<button class="btn" data-do="bring">Bring in</button>' : '') + (HOSTED || APP ? '<button class="btn" data-do="notes">Notes</button>' : '') + '</div>', { topic: (d, el) => helpTopic(el), ok: closeSheet, notes: () => openNotes(''), copy: openExport, bring: openBringIn, news: () => openNews(true), home: openHomescreen, motion: () => { closeSheet(); motionAsk(false); } });
}
function helpTopic(el) {
  const box = el.closest('.acc'), was = box.classList.contains('open');
  ui.sheet.querySelectorAll('.acc').forEach(a => { a.classList.remove('open'); a.querySelector('ul').hidden = true; const b = a.querySelector('.wrow'); b.setAttribute('aria-expanded', 'false'); b.querySelector('.chev').textContent = '⌄'; });
  if (!was) { box.classList.add('open'); box.querySelector('ul').hidden = false; el.setAttribute('aria-expanded', 'true'); el.querySelector('.chev').textContent = '⌃'; const bar = ui.sheet.querySelector('.shead'); ui.sheet.scrollTop = box.offsetTop - (bar ? bar.offsetHeight : 0) - 4; }
}
$('#btn-help').addEventListener('click', openHelp);
$('#petname').addEventListener('click', () => openSheet('<h2>Name your Glimmerkin</h2><form class="field" id="rename-form"><input id="rename-input" maxlength="14" autocomplete="off" aria-label="Name" value="' + esc(S.pet.name) + '"><button class="btn main" style="flex:none;padding:0 18px" type="submit">Save</button></form>', {}, null));
ui.sheet.addEventListener('submit', e => { e.preventDefault(); const v = ($('#rename-input') || {}).value; if (v && v.trim()) { S.pet.name = v.trim().slice(0, 14); save(); updateHud(); } closeSheet(); });

function openLittles() {
  const party = new Set(S.party);
  openSheet('<h2>Your littles</h2><p class="dim">Up to three travel with you. Tap one for its sheet, to change its place or give it a charm.</p>' + (S.burrow && S.burrow.littles.length ? '<p class="dim">' + S.burrow.littles.length + (S.burrow.littles.length > 1 ? ' more live' : ' more lives') + ' in the burrow in the garden.</p>' : '') + '<div class="lgrid">' + S.littles.map(l => { const L = littleLevel(l.xp || 0), mx = maxSparks(l), ks = kindsOf(l); return '<button class="ltile' + (party.has(l.id) ? ' in' : '') + '" data-do="open" data-id="' + l.id + '" aria-label="' + esc(l.name) + (party.has(l.id) ? ', in the party' : ', resting') + '">' + (party.has(l.id) ? '<span class="badge">Party</span>' : '') + '<canvas data-ic="little:' + l.id + '" data-size="60"></canvas><strong>' + esc(l.name) + '</strong><small>' + esc(ks.length > 1 ? kindLabel(l) : rareName(l)) + ' · Lv ' + L + '</small><small class="does">' + esc(ks.map(k => KINDS[k].does).join(' · ')) + '</small>' + pips(mx, mx) + '</button>'; }).join('') + '</div>' + songCard() + eggsSection() + awayCard() + '<div class="btns"><button class="btn" data-do="ok">Done</button><button' + btnAttrs('main', S.party.length < 2 ? 'Copy me needs two littles on the nest.' : '') + ' data-do="copy">Play copy me</button></div>' + (S.party.length < 2 ? '<p class="dim" style="margin-top:8px">Copy me needs two littles on the nest.</p>' : ''), { ok: closeSheet, open: d => openLittle(d.id), egg: d => openHatchery(+d.i, true), away: openAway, copy: () => { closeSheet(); startCopy(); }, song: () => { closeSheet(); startSong(true); } });
}
function openLittle(id) {
  const l = petById(id); if (!l) return; const inP = S.party.includes(id), L = littleLevel(l.xp || 0);
  const pick = (k, label, n) => '<button class="pick ' + ((l.charm || '') === k ? 'in' : '') + '" data-do="charm" data-k="' + k + '"' + (k && !n && l.charm !== k ? ' disabled style="opacity:.35"' : '') + '>' + (k ? '<canvas data-ic="thing:charm:' + k + '" data-size="40"></canvas>' : '<span style="height:40px;display:grid;place-items:center;font-size:20px">–</span>') + label + (k ? ' ×' + n : '') + '</button>';
  const any = Object.keys(CHARMS).some(k => S.charms[k] > 0) || l.charm;
  openSheet('<div class="card"><canvas data-ic="little:' + l.id + '" data-size="84"></canvas><div class="tx"><strong>' + esc(l.name) + '</strong><small>' + esc(kindLabel(l)) + ' · Lv ' + L + (L >= GROWN_AT ? ', grown up' + pathGrown(l) : '') + ' · ' + maxSparks(l) + ' sparks</small><small>' + esc(skillLine(l)) + '</small></div></div>' + personaSection(l) + pathSection(l) + (littleWishLive() && S.lwish.id === id ? '<p class="dim">Wishes for ' + esc(littleWishText(S.lwish)) + '.</p>' : '') + friendsSection(id) + nbMetSection(l) + starfruitSection(l) + gameSection(l) + '<h3>Charm</h3>' + (any ? '<div class="party">' + pick('', 'None', 0) + Object.keys(CHARMS).map(k => pick(k, CHARMS[k].name, S.charms[k] || 0)).join('') + '</div>' + (l.charm ? '<p class="dim" style="margin-top:8px">' + esc(CHARMS[l.charm].text) + '</p>' : '') : '<p class="dim">No charms yet. They turn up in far corners of worlds and in the trader\'s basket.</p>') + (S.burrow && burrowRoom() > 0 && S.littles.length > 1 || canGo(l) ? '<div class="btns">' + (S.burrow && burrowRoom() > 0 && S.littles.length > 1 ? '<button class="btn" data-do="burrow">Move to the burrow</button>' : '') + (canGo(l) ? '<button class="btn" data-do="adv">Go on an adventure</button>' : '') + '</div>' : '') + '<div class="btns"><button class="btn" data-do="back">Back</button><button class="btn main" data-do="party">' + (inP ? 'Rest at the nest' : 'Add to party') + '</button></div>', {
    back: openLittles, party: () => { toggleParty(id); openLittle(id); }, star: () => feedLittleStar(id), friend: d => openLittle(d.id), game: d => playLittleGame(id, d.id), burrow: () => sendToBurrow(id), adv: () => openLetGo(id),
    charm: d => { const k = d.k || null; if (l.charm === k) return; if (k && !(S.charms[k] > 0)) return; if (l.charm) S.charms[l.charm] = (S.charms[l.charm] || 0) + 1; if (k) S.charms[k]--; l.charm = k; if (!k) delete l.charm; sfx('pick'); save(); openLittle(id); }
  });
}
/* Once the Glimmerkin has every starfruit mark, a starfruit can go to a little instead: it gives the little one mark of
   its own, for good. */
const allMarks = () => Object.keys(MARKS).every(k => (S.pet.marks || []).includes(k));
function starfruitSection(l) {
  if (!allMarks()) return '';
  if (l.mark) return '<h3>Starfruit</h3><p class="dim">' + esc(l.name) + ' has ' + MARKS[l.mark] + ', from a starfruit.</p>';
  const n = S.pantry.star || 0;
  return '<h3>Starfruit</h3><div class="list"><button class="card' + (n ? '' : ' off') + '" data-do="star"' + (n ? '' : ' disabled') + '><canvas data-ic="thing:star" data-size="48"></canvas><span class="tx"><strong>Feed ' + esc(l.name) + ' a starfruit</strong><small>' + (n ? 'Gives it a look of its own, for good.' : 'No starfruit in the pantry. They turn up in worlds and at the trader.') + '</small></span>' + (n ? '<span class="tag">' + n + ' left</span>' : '') + '</button></div>';
}
function feedLittleStar(id) {
  const l = petById(id); if (!l || l.mark || !allMarks() || !(S.pantry.star > 0)) return;
  const k = Object.keys(MARKS)[Math.floor(Math.random() * Object.keys(MARKS).length)];
  S.pantry.star--; l.mark = k; S.j.littleStars = (S.j.littleStars || 0) + 1; sfx('grow'); save(); rebuildHome(); openLittle(id);
  toast(l.name + ' munches the starfruit, glows, and now has ' + MARKS[k] + '.', 4600);
}
function toggleParty(id) {
  const i = S.party.indexOf(id);
  if (i >= 0) { if (S.party.length <= 1) { toast('Someone has to come along.'); return; } S.party.splice(i, 1); }
  else { if (S.party.length >= 3) { toast('Three at most. Rest one first.'); return; } S.party.push(id); }
  layoutHome(); save();
}
function rollPortals(force) {
  const now = Date.now(); if (!force && S.portals && S.portals.list && S.portals.list.length === 3 && now - S.portals.at < 3 * 3600e3) return;
  const r = RNG((now % 2147483647) | 0), bs = r.shuffle(BIOMES.slice()).slice(0, 3), ww = wishLive(), sizes = r.shuffle(S.quests < 1 ? ['nook', 'nook', 'vale'] : S.quests < 4 ? ['nook', 'vale', 'realm'] : ['vale', 'realm', 'realm']);
  const rb = unlocked('journey') ? regionBiome(S.reg.i) : null; if (rb && !bs.includes(rb)) bs[1] = rb;   // the journey's region is always on offer
  if (ww && ww.k === 'visit' && !bs.some(b => b.id === ww.a)) bs[2] = BIOMES.find(b => b.id === ww.a) || bs[2];   // a wished-for world stays on offer
  const lw = littleWishLive(), keep = [rb && rb.id, ww && ww.k === 'visit' && ww.a], free = [0, 1, 2].find(i => !keep.includes(bs[i].id));
  if (lw && lw.k === 'visit' && !bs.some(b => b.id === lw.a) && free !== undefined) bs[free] = BIOMES.find(b => b.id === lw.a) || bs[free];   // so is a little's
  S.portals = { at: now, list: bs.map((b, i) => ({ seed: r.int(1, 2147483646), biome: b.id, size: sizes[i], name: worldName(r, b) })), rare: { seed: r.int(1, 2147483646), biome: r.pick(BIOMES).id, size: 'realm', rare: true, name: 'The ' + r.pick(['Hollow', 'Garden', 'Stair', 'Harbour']) + ' Behind the Stars' }, boss: regionPortal(r) };
  // from the journey's third region on, one portal that is not the region's own leads to a wild world (4.4.18)
  if (wildOpen()) { const i = S.portals.list.findIndex(o => !rb || o.biome !== rb.id); if (i >= 0) S.portals.list[i].size = 'wild'; }
  // from the thirteenth quest, now and then one portal that is not a wild world leads to a great world (4.4.32)
  if (unlocked('great')) { const o = S.portals.list.find(p => p.size !== 'wild' && rollGreat(p.seed)); if (o) o.size = 'great'; }
  // once shaped worlds have opened, about half the other portals lead to one (4.4.30): rolled from each portal's own numbers
  if (unlocked('shapes')) for (const o of S.portals.list) if (o.size !== 'wild' && o.size !== 'great') { const sh = rollShape(o.seed); if (sh) o.shape = sh; }
  // now and then a locked world, asking for one or two of the tools the player holds (4.4.10); rolled last, so the other portals are as they were
  const held = LOCK_TOOLS.filter(t => S.tools[t] > 0);
  if (S.quests >= LOCKED_FROM && held.length && r.chance(LOCKED_RATE)) { const b = r.pick(BIOMES), needs = r.shuffle(held).slice(0, held.length > 1 && r.chance(0.5) ? 2 : 1); S.portals.locked = { seed: r.int(1, 2147483646), biome: b.id, size: 'vale', locked: true, needs, name: 'The ' + r.pick(['Bramble', 'Sealed', 'Hidden', 'Keyhole', 'Moonbound']) + ' ' + r.pick(['Steps', 'Hollow', 'Stair', 'Gate', 'Vale']) }; }
}
const LOCKED_FROM = 4, LOCKED_RATE = 0.25;   // locked worlds begin after this many quests, and come with about one roll of the portals in four
/* A locked world's card: what it needs, set aside when you go, and the vault inside. */
function lockedCard(o, tired) {
  const B = BIOMES.find(b => b.id === o.biome) || BIOMES[0], miss = o.needs.filter(t => !(S.tools[t] > 0)), off = tired || miss.length > 0;
  return '<button class="card' + (off ? ' off' : '') + '" data-do="go" data-i="locked"' + (off ? ' disabled' : '') + ' style="border-color:#b99cff;background:rgba(185,156,255,.1)"><span style="position:relative;flex:none;display:block;width:60px;height:60px"><canvas data-ic="biome:' + B.id + '" data-size="60"></canvas><canvas data-ic="padlock" data-size="26" style="position:absolute;right:-6px;bottom:-6px"></canvas></span><span class="tx"><strong>' + esc(o.name) + '</strong><small>Locked world · ' + B.name + ' · ' + SIZES[o.size].label + '</small><small style="color:var(--mist);font-weight:700;margin-top:4px">You will need</small><span class="loot" style="font-size:14px;margin:2px 0 4px;gap:12px">' + o.needs.map(t => '<span><canvas data-ic="thing:tool:' + t + '" data-size="24"></canvas>' + TOOLS[t].name + ', for a ' + LOCK_SAY[t].name + '</span>').join('') + '</span><small>' + (miss.length ? 'You no longer have ' + miss.map(t => 'a ' + TOOLS[t].name.toLowerCase()).join(' or ') + '. The trader sells them.' : (o.needs.length > 1 ? 'They are set aside when you go, and stay yours' : 'It is set aside when you go, and stays yours') + ' if you leave early.') + '</small><small style="color:#cdb8ff">Inside: a treasure vault, always.</small></span><span class="tag cost">Go</span></button>';
}
/* A banner you own can call a portal to its world type, once each time the portals drift. The new portal takes the
   place of one the journey, a wish or a little's wish is not holding on to. */
function bannerSection(tired) {
  const own = BIOMES.filter(b => S.decor.includes('decor:banner:' + b.id)); if (!own.length || !S.portals) return '';
  if (S.portals.banner) { const B = BIOMES.find(b => b.id === S.portals.banner) || BIOMES[0]; return '<p class="dim" style="margin-top:12px">Your ' + B.name + ' banner called a portal. Banners call again when the portals drift.</p>'; }
  if (bannerPlace() === undefined) return '<h3>Follow a banner</h3><p class="dim">No banner can call a portal just now: the journey and today\'s wishes are holding on to all three. Banners can call again when a wish is granted or the portals drift.</p>';
  return '<h3>Follow a banner</h3><p class="dim">A banner you own can call a portal to its world type, once each time the portals drift.</p><div class="party">' + own.map(b => '<button class="pick" data-do="banner" data-b="' + b.id + '"' + (tired ? ' disabled' : '') + '><canvas data-ic="thing:decor:banner:' + b.id + '" data-size="40"></canvas>' + b.name + '</button>').join('') + '</div>';
}
/* Which of the three portals a banner's portal would take the place of, or undefined when all three are held. */
function bannerPlace() {
  const rb = unlocked('journey') ? regionBiome(S.reg.i) : null, ww = wishLive(), lw = littleWishLive(), keep = [rb && rb.id, ww && ww.k === 'visit' && ww.a, lw && lw.k === 'visit' && lw.a];
  return [2, 0, 1].find(j => !keep.includes(S.portals.list[j].biome));
}
function followBanner(id) {
  const B = BIOMES.find(b => b.id === id); if (!B || !S.portals || S.portals.banner || !S.decor.includes('decor:banner:' + id)) return;
  const L = S.portals.list, i = bannerPlace(); if (i === undefined) return;
  const r = RNG((Date.now() % 2147483647) | 0); L[i] = { seed: r.int(1, 2147483646), biome: id, size: 'vale', name: worldName(r, B), banner: true }; S.portals.banner = id;
  S.j.banners = (S.j.banners || 0) + 1; sfx('tinkle'); save(); toast('Your ' + B.name + ' banner flutters, and a portal to ' + B.name + ' opens.', 3600);
}
/* Which pair skills the party can use, so choosing three littles is a real choice. */
function togetherLine() {
  const ls = partyLittles(), kinds = new Set(); ls.forEach(l => kindsOf(l).forEach(k => kinds.add(k)));
  const can = PAIR_OBS.filter(o => PAIRS[o].pair.every(k => kinds.has(k)));
  if (can.length) return 'Together they can ' + can.map(o => PAIRS[o].skill.toLowerCase() + ' (' + PAIRS[o].pair.map(k => KINDS[k].label).join(' and ') + ')').join(', ') + '.';
  return 'No two of them work together. Ember and Tide make steam, Stone and Bloom uproot, Gale and Glow shatter.';
}
/* Rest a quest needs, and the line Where to? shows about it: too tired (with a way to bed), or asleep (choosing a portal wakes it). */
const TRAVEL_REST = 25;
function restWait() { const s = Math.ceil(Math.max(0, TRAVEL_REST - S.pet.rest) * 4 / chimeRest()); return s < 90 ? 'about ' + Math.max(5, Math.ceil(s / 5) * 5) + ' seconds' : 'about ' + Math.round(s / 60) + ' minutes'; }
function restLine() {
  const p = S.pet, n = esc(p.name), r = Math.floor(p.rest);
  if (p.rest >= TRAVEL_REST) return p.asleep ? '<p class="dim">' + n + ' is asleep' + (dreamPortal() ? ', dreaming of ' + esc(dreamPortal().name) : '') + '. Choosing a portal wakes it.</p>' : '';
  if (p.asleep) return '<p>' + n + ' is asleep and needs ' + TRAVEL_REST + ' Rest to travel. Rest is ' + r + ', so ' + restWait() + ' more.</p>';
  return '<p>' + n + ' is too tired to travel. Rest is ' + r + ' and a quest needs ' + TRAVEL_REST + '.</p><div class="btns"><button class="btn main" data-do="bed">Put to bed</button></div>';
}
function putToBed() { const p = S.pet; closeSheet(); p.asleep = true; ui.tray.hidden = true; sfx('purr'); toast(p.name + ' curls up. Ready to travel in ' + restWait() + '.', 3200); save(); updateHud(); }
/* Where to? (4.4): the party, then the portals, then the picnic basket and the other places. Friends in this party
   and the picnic basket fold into one row each, opened with a tap; the sheet keeps its place when drawn again. */
const wtFold = { friends: false, basket: false };
let wtShown = false;
function friendsRow() {
  const ls = partyLittles(); if (ls.length < 2) return '';
  const pairs = []; for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) pairs.push([ls[i], ls[j], questsTogether(ls[i].id, ls[j].id)]);
  const near = pairs.filter(q => q[2] < FRIENDS_AT).sort((a, b) => b[2] - a[2])[0], fr = pairs.filter(q => q[2] >= FRIENDS_AT).length;
  const line = near ? near[0].name + ' and ' + near[1].name + ': friends after ' + questsLeft(near[2]) : fr === pairs.length ? (fr === 1 ? 'The two of them are friends.' : 'All of them are friends.') : '';
  return '<button class="wrow" data-do="fold" data-f="friends" aria-expanded="' + wtFold.friends + '"><canvas data-ic="heart:1" data-size="20"></canvas><span class="tx"><strong>Friends in this party · ' + pairs.length + (pairs.length === 1 ? ' pair' : ' pairs') + '</strong>' + (wtFold.friends ? '' : '<small>' + esc(line) + '</small>') + '</span><span class="chev" aria-hidden="true">' + (wtFold.friends ? '⌃' : '›') + '</span></button>';
}
function basketRow() {
  const n = S.basket.length;
  return '<button class="wrow" data-do="fold" data-f="basket" aria-expanded="' + wtFold.basket + '"><canvas data-ic="' + (n ? 'berry:' + S.basket[0] : 'berry:bloom') + '" data-size="26"></canvas><span class="tx"><strong>Picnic basket · ' + n + ' of ' + BASKET_MAX + '</strong>' + (wtFold.basket ? '' : '<small>' + (n ? S.basket.map(el => BERRY[el]).join(', ') : 'Empty. Pack up to ' + BASKET_MAX + ' berries for sparks on the way.') + '</small>') + '</span><span class="chev" aria-hidden="true">' + (wtFold.basket ? '⌃' : '›') + '</span></button>';
}
const placeTile = (d, ic, name, line, hi) => '<button class="place" data-do="' + d + '"' + (hi ? ' style="border-color:var(--lantern)"' : '') + '><canvas data-ic="' + ic + '" data-size="34"></canvas><span><strong>' + name + '</strong><small>' + esc(line) + '</small></span></button>';
function journeyTile() { const i = S.reg.i; return placeTile('journey', 'thing:map', 'The journey', i < BIOMES.length ? 'Region ' + (i + 1) + ' of ' + BIOMES.length : 'Every region open'); }
function gardenTile() { const g = ensureGarden(), n = inBloom(), w = toTend(); return placeTile('garden', 'flower:bloom', 'The garden', !g.gift ? 'A gift is waiting' : !allBeds().length ? 'Nothing planted yet' : w ? w + ' to tend' : n ? n + ' in bloom' : 'Nothing in bloom yet'); }
function villageTile() { const n = S.elders.length; return placeTile('village', 'elder:' + (n - 1), 'Glimmer village', n + (n === 1 ? ' elder' : ' elders')); }
function requestsTile() { const R = todaysRequests(), n = R.done.filter(Boolean).length, can = R.list.some((q, i) => !R.done[i] && reqHave(q) >= q.n); return placeTile('requests', 'board', 'The requests board', n >= REQ_A_DAY ? 'All filled today' : n + ' of ' + REQ_A_DAY + ' filled today', can); }
function openQuestSheet() {
  const p = S.pet; rollPortals(); partyLittles(); const rb = regionBiome(S.reg.i); if (!S.portals.rare || (rb && (!S.portals.boss || S.portals.boss.biome !== rb.id))) rollPortals(true);
  const tired = p.rest < TRAVEL_REST, party = new Set(S.party), rare = S.maps >= 3;
  const card = (o, i) => { const B = BIOMES.find(b => b.id === o.biome), SH = o.size !== 'wild' && o.size !== 'great' && o.shape && SHAPES[o.shape], Z = o.size === 'great' ? { label: GREAT.label + ' world', need: GREAT.need } : SH ? { label: SH.label + ' world', need: SH.need } : SIZES[o.size], er = journeyErrand(o), ol = observatoryLine(o); return '<button class="card' + (tired ? ' off' : '') + '" data-do="go" data-i="' + i + '"' + (tired ? ' disabled' : '') + (o.rare ? ' style="border-color:var(--lantern);background:rgba(255,207,107,.1)"' : '') + '><canvas data-ic="' + (o.rare ? 'thing:map' : 'biome:' + B.id) + '" data-size="60"></canvas><span class="tx"><strong>' + esc(o.name) + '</strong><small>' + (o.region ? 'Journey · ' + B.name + ' · a boss gloom guards the way out' : o.rare ? 'Rare portal · ' + B.name + ' · a boss gloom guards the way out' : B.name + ' · ' + Z.label + ' · ' + (er ? 'a journey errand' : Z.need + ' star shards wake the way out')) + '</small>' + portalFormLine(o.biome) + '<small>' + (o.region ? 'Beat it to open the next region of the journey.' : o.rare ? 'Uses your three map pieces. A twin egg waits inside' + (eggRoom() <= 0 ? ', but ' + fullLine().replace(/^The/, 'the') + ', so it will turn into stardust.' : nestRoom() <= 0 ? '. The nest is full, so it will go to the burrow.' : '.') : er ? 'Errand: ' + errandTitle(er) + '.' : BERRY[B.el] + ' grows here' + (rb && rb.id === B.id ? ' · counts towards the journey' : '')) + '</small>' + (ol ? '<small style="color:var(--mint)">' + esc(ol) + '</small>' : '') + '</span><span class="tag cost">Go</span></button>'; };
  const y = wtShown && !ui.sheet.hidden ? ui.sheet.scrollTop : 0, fold = (f, row, body) => row ? '<div class="wfold' + (wtFold[f] ? ' open' : '') + '">' + row + '<div class="wbody"' + (wtFold[f] ? '' : ' hidden') + '>' + body + '</div></div>' : '';
  const places = [unlocked('journey') ? journeyTile() : '', unlocked('garden') ? gardenTile() : '', villageOpen() ? villageTile() : '', unlocked('requests') ? requestsTile() : '', roadOpen() ? roadTile() : '', tripsOpen() ? tripsTile() : ''].filter(Boolean);
  openSheet('<h2>Where to?</h2><h3>Party · ' + party.size + ' of 3 · tap to swap</h3><div class="party strip">' + S.littles.map(l => '<button class="pick ' + (party.has(l.id) ? 'in' : '') + '" data-do="toggle" data-id="' + l.id + '" aria-pressed="' + party.has(l.id) + '">' + (party.has(l.id) && S.party.some(o => o !== l.id && areFriends(o, l.id)) ? '<canvas class="hrt" data-ic="heart:1" data-size="14" aria-hidden="true"></canvas>' : '') + '<canvas data-ic="little:' + l.id + '" data-size="44"></canvas>' + esc(l.name) + '</button>').join('') + '</div>' +
    '<p class="dim" style="margin-top:8px">' + (p.joy >= 60 ? 'Joy is high: every little starts with an extra spark.' : 'Joy is under 60, so no extra spark. A good stroke fixes that.') + ' ' + (p.belly >= 60 ? 'Belly is full enough to Rally once and bring home an extra berry.' : 'Belly is under 60, so no Rally and no extra berry.') + (unlocked('together') ? ' ' + togetherLine() : '') + '</p>' +
    fold('friends', friendsRow(), partyFriends()) + restLine() +
    '<h3>Portals</h3><div class="list">' + (unlocked('today') ? todayCard() : '') + (heartOpen() && S.portals.boss ? card(S.portals.boss, 'boss') : '') + (rare ? card(S.portals.rare, 'rare') : '') + (S.portals.locked ? lockedCard(S.portals.locked, tired) : '') + S.portals.list.map(card).join('') + '</div><p class="dim" style="margin-top:10px">Portals drift to new worlds every few hours, and after every quest.' + (!rare && S.maps > 0 ? ' Map pieces: ' + S.maps + ' of 3. A full map reveals a rare portal.' : '') + '</p>' + bannerSection(tired) +
    (basketOpen() ? '<h3>Before you go</h3>' + fold('basket', basketRow(), basketBlock()) : '') +
    (places.length ? '<h3>Other places</h3><div class="places">' + places.join('') + '</div>' : ''), { fold: d => { wtFold[d.f] = !wtFold[d.f]; openQuestSheet(); }, toggle: d => { toggleParty(d.id); openQuestSheet(); }, banner: d => { followBanner(d.b); openQuestSheet(); }, journey: () => openJourney(openQuestSheet), requests: () => openRequests(openQuestSheet), road: () => openRoad(openQuestSheet), trips: () => openTrips(openQuestSheet), pack: d => { basketPack(d.el); openQuestSheet(); }, unpack: d => { basketUnpack(+d.i); openQuestSheet(); }, garden: enterGarden, village: enterVillage, bed: putToBed, go: d => { closeSheet(); if (d.i === 'today' && (todayDone() || !unlocked('today'))) return; if (p.asleep && p.rest >= TRAVEL_REST) { p.asleep = false; updateHud(); } startQuest(d.i === 'today' ? todayPortal() : d.i === 'locked' ? S.portals.locked : d.i === 'rare' ? S.portals.rare : d.i === 'boss' ? S.portals.boss : S.portals.list[+d.i]); } }, () => { wtShown = false; });
  wtShown = true; ui.sheet.scrollTop = y;
}

/* ---------- home input ---------- */
function homeHit(pt) {
  const H = home, near = (o, r) => o && Math.hypot(pt.x - o.x, pt.y - o.y) < r;
  const rb = roomBtnAt(pt); if (rb) return { k: 'room', go: rb.go };   // a room's name at the top (4.3.7)
  if (near(H.peekAt, Math.max(26, H.baseS * 0.2))) return { k: 'peek', go: H.peekAt.go };   // a little peeking in from a room (4.3.12)
  for (const eg of H.eggs) if (Math.hypot(pt.x - eg.x, pt.y - eg.y) < Math.max(22, H.baseS * 0.14)) return { k: 'egg', i: eg.i };
  if (S.heir && near({ x: H.heirPos && H.heirPos.x, y: H.heirPos && H.heirPos.y - H.baseS * 0.13 }, Math.max(24, H.baseS * 0.16))) return { k: 'heir' };
  let lf = null, ld = H.baseS * 0.26;   // the nearest little, where two stand close together
  for (const f of H.lits) { const d = f.room ? Infinity : Math.hypot(pt.x - f.x, pt.y - (f.y - H.baseS * 0.2)); if (d < ld) { ld = d; lf = f; } }
  // A bubble waiting its turn: drawn over the toys, so it answers first (a glint can sit over the music box).
  for (const g of H.glints || []) if (near(g, Math.max(20, bs8(H)))) return g.k === 'adv' ? { k: 'adv', id: g.id } : { k: g.k };
  const bd = S.toys.ball ? Math.hypot(pt.x - H.ball.px, pt.y - (H.ball.py - H.baseS * 0.08)) : Infinity;
  if (bd < 26 && !(lf && ld < bd)) return { k: 'ball' };   // unless a little standing over it is nearer
  if (S.toys.musicbox && near({ x: H.box && H.box.x, y: H.box && H.box.y - H.baseS * 0.08 }, 28)) return { k: 'box' };
  if (near(H.gift, Math.max(24, H.baseS * 0.2))) return { k: 'gift' };
  if (near(H.bubble, 30)) return { k: 'wish' };
  const ab = adventureHit(pt); if (ab) return { k: 'adv', id: ab };
  if (near(H.lbubble, 22)) return { k: 'lwish' };
  if (near(H.gbubble, 24)) return { k: 'game' };
  const of = S.offer && litOf(S.offer.id); if (of && Math.hypot(pt.x - of.x, pt.y - (of.y - H.baseS * 0.25)) < H.baseS * 0.3) return { k: 'lit', id: of.l.id };   // the little holding up a keepsake
  if (near(H.vasePos, 22)) return { k: 'vase' };
  if (elderAt(H, pt) && !(Math.abs(pt.x - H.cx) < H.petS * 0.4)) return { k: 'elder' };   // only while the rooms are shut: then it sits in the nook
  if (nbDropAt(H, pt) && !(Math.abs(pt.x - H.cx) < H.petS * 0.4)) return { k: 'nbv' };   // a neighbour's Glimmerkin dropping by
  const gi = nbGuestAt(H, pt); if (gi >= 0) return { k: 'guest', i: gi };   // a neighbour's little staying the night
  if (lf && lf.y > H.gy + H.ry * 0.3) return { k: 'lit', id: lf.l.id };   // a little standing in front of the Glimmerkin
  if (Math.abs(pt.x - H.cx - touchDx()) < H.petS * 0.58 && pt.y > H.gy - H.petS * 1.25 && pt.y < H.gy + H.petS * 0.12) return { k: 'pet' };
  if (H.balloon && Math.abs(pt.x - H.balloon.x) < H.balloon.s * 0.7 && Math.abs(pt.y - H.balloon.y - H.balloon.s * 0.1) < H.balloon.s * 0.95) return { k: 'trader' };
  for (let i = 0; i < 8; i++) if (near(H.stonePos[i], 30)) return { k: 'stone', i };   // a moving target: a little more room
  for (let i = 0; i < 6; i++) if (near(H.chimePos[i], 22)) return { k: 'chime', i };   // before the littles: perched littles sit between the chimes
  if (lf) return { k: 'lit', id: lf.l.id };
  if (H.keepPos) for (let i = 0; i < H.keepPos.length; i++) if (near(H.keepPos[i], 16)) return { k: 'keep', i };   // behind the littles
  const li = lanternAt(pt); if (li >= 0) return { k: 'lant', i: li };
  return null;
}
function homeDown(pt) { const H = home; if (roomDown(pt)) return; H.idleAt = T; H.ptr = { x: pt.x, y: pt.y, moved: 0, hit: homeHit(pt), t0: T, path: [{ x: pt.x, y: pt.y }] }; H.rubAcc = 0; H.carry = null; H.moving = null; }
function homeMove(pt) {
  const H = home; if (roomMove(pt)) return; const q = H.ptr; if (!q) return; const d = Math.hypot(pt.x - q.x, pt.y - q.y); q.moved += d; q.x = pt.x; q.y = pt.y; if (!q.hit && q.path.length < 400) q.path.push({ x: pt.x, y: pt.y });
  if (q.hit && q.hit.k === 'room') return;
  if (H.moving) { moveThing(pt); return; }
  if (touchMove(q, pt, d)) return;
  if (H.carry || !q.hit || !['pet', 'egg', 'lit', 'heir', 'elder'].includes(q.hit.k)) return; H.rubAcc += d;
  while (H.rubAcc > 34) { H.rubAcc -= 34; if (q.hit.k === 'pet') strokePet(); else if (q.hit.k === 'lit') strokeLittle(q.hit.id); else if (q.hit.k === 'heir') strokeHeir(); else if (q.hit.k === 'elder') strokeElder(); else strokeEgg(q.hit.i); }
}
function homeUp() {
  const H = home; if (roomUp()) return; const q = H.ptr; H.ptr = null; if (!q) return;
  if (H.carry) { dropLittle(q); return; }
  if (H.moving) { endMove(); return; }
  if (q.hit && q.hit.k === 'room') { roomFromNest(q); return; }
  if (touchUp(q)) return;
  if (q.moved > 12) { if (q.hit && touched) save(); else if (!q.hit) gestureDone(q.path); return; }
  if (!q.hit) { ui.tray.hidden = true; return; }
  const p = S.pet, k = q.hit.k;
  if (BUBBLE_ORDER.includes(k)) { H.btCur = k; H.btAt = T; }   // a tapped bubble, or its glint, has the next turn
  if (k === 'pet') { if (p.asleep) { p.asleep = false; toast(p.name + ' is awake.'); save(); updateHud(); } H.pa.hopV = 300; setMood('happy', 0.7); sfx('chirp'); }
  else if (k === 'egg') { const e = S.eggs[q.hit.i]; toast(eggChoosable(e) ? 'Rub the egg to warm it. To choose what hatches, open Littles.' : 'Rub the egg to warm it.'); strokeEgg(q.hit.i); }
  else if (k === 'heir') { if (S.heir.warm >= 100) askHatch(); else { toast('Rub the starlit egg to warm it.'); strokeHeir(); } }
  else if (k === 'elder') elderTap();
  else if (k === 'nbv') openDropBy();
  else if (k === 'guest') nbOpenGuest(q.hit.i);
  else if (k === 'lit' && H.copy) copyTap(q.hit.id);
  else if (k === 'lit' && p.asleep) snuggle(q.hit.id);
  else if (k === 'keep') keepStory(q.hit.i);
  else if (k === 'vase') openVase();
  else if (k === 'lit' && S.offer && S.offer.id === q.hit.id) acceptKeep();
  else if (k === 'lit' && H.tower && H.tower.ids.includes(q.hit.id)) topple();
  else if (k === 'lit') { const l = petById(q.hit.id), tap = H.litTap; H.litTap = { id: q.hit.id, t: T }; if (!l) return; if (tap && tap.id === l.id && T - tap.t < 0.45) { H.litTap = null; littleTrick(l.id); } else { sfx('pick'); toast(tapLine(l), 3800); } }
  else if (k === 'ball') { const b = H.ball; b.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 0.9); b.hopV = 230; H.chaseT = 3; H.kicks = 0; sfx('pick'); play(2); wishEvent('play', 'ball'); }
  else if (k === 'box') { H.boxT = 4.2; sfx('box'); play(3); wishEvent('play', 'musicbox'); }
  else if (k === 'stone') { H.stoneLit[q.hit.i] = 1; sfx('note', CHIME_NOTES[q.hit.i]); toast('Chime stone ' + (q.hit.i + 1) + ' of 8. ' + (S.chimes < 2 ? 'Find one more and the nest starts to play a tune.' : 'Each one adds a note to the tune the nest plays.'), 3200); }
  else if (k === 'chime') { H.kick[q.hit.i] = 1; sfx('tinkle'); }
  else if (k === 'trader') { sfx('chirp'); openShop(); }
  else if (k === 'wish') { sfx('chirp'); openWish(); }
  else if (k === 'lwish') { sfx('chirp'); openLittleWish(); }
  else if (k === 'game') { sfx('chirp'); openGameAsk(); }
  else if (k === 'adv') { sfx('chirp'); openLetGo(q.hit.id); }
  else if (k === 'gift') openGift();
  else if (k === 'peek') { H.peek = null; roomGo(q.hit.go); }
}
