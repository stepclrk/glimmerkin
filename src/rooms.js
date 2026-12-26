/* ===== Rooms of the nest (section 4.3.7) =====
   From the sixteenth finished quest the nest has a room to each side: the store to the left, with a jar for each
   berry in the pantry, the cooking pot's treats and the keepsakes the nest's rim has no room for, and the sleeping
   nook to the right, where littles nap in hammocks. The rooms' names at the top of the nest take you there, with a
   tap or a swipe from the name; in a room a swipe sideways, or its name for the nest, takes you back. A swipe
   anywhere else in the nest is still a trick (4.3.1). Once a room has been visited (S.rooms), resting littles
   wander between the three by the clock. */
const ROOM_SLOT = 300;          // seconds: each resting little's room is rolled every five minutes
const NOOK_BEDS = 4, STORE_SPOTS = 3, ROOM_KEEPS = 18;   // hammocks, littles in the store, keepsakes kept once the store is open
const NEST_REST = 2;   // resting littles the nest keeps at most while there is room in the rooms (4.3.12)
const PEEK_EVERY = 24, PEEK_TIME = 4.5;   // seconds between peeks from a room, and how long one lasts
const ROOM_NAME = { '-1': 'The store', '0': 'The nest', '1': 'The sleeping nook' };
const roomsOpen = () => unlocked('rooms');
const keepMax = () => S.rooms ? ROOM_KEEPS : KEEP_MAX;
function roomSlot() { return Math.floor(Date.now() / 1000 / ROOM_SLOT); }
// Where a resting little is for one slot: about one in four in the nook, one in five in the store, the rest at home.
function roomRoll(l, slot) { const r = RNG(((l.seed || 1) * 7919 + slot * 104729) >>> 0); r.f(); const u = r.f(); return u < 0.25 ? 1 : u < 0.45 ? -1 : 0; }
// Littles who stay in the nest whatever the clock says: anyone the nest is waiting on, or who is busy there.
function roomStays() {
  const H = home, ids = new Set(S.party), w = littleWishLive(), g = gameAskLive(), a = adventureAsker();
  if (S.offer) ids.add(S.offer.id); if (w) ids.add(w.id); if (g) ids.add(g.id); if (a) ids.add(a.id);
  if (H.carry) ids.add(H.carry.id); if (H.tower) H.tower.ids.forEach(id => ids.add(id)); if (H.life) H.life.ids.forEach(id => ids.add(id));
  if (H.welcome) H.welcome.ids.forEach(id => ids.add(id));
  return ids;
}
/* Each frame in the nest: the slide between rooms, and which room each little is in. */
function roomsTick(H, dt) {
  H.room = H.room || 0; H.roomX = H.roomX || 0;
  const d = H.room - H.roomX; H.roomX = Math.abs(d) < 0.002 ? H.room : H.roomX + d * Math.min(1, dt * 9);
  if (!roomsOpen() && H.room) roomGo(0, true);
  const roam = !!S.rooms && roomsOpen() && !S.pet.asleep, stay = roam ? roomStays() : null, slot = roomSlot(), n = { '-1': 0, '1': 0 }, want = new Map();
  for (const f of H.lits) {
    let r = 0;
    if (roam && !stay.has(f.l.id)) { r = roomRoll(f.l, slot); if (r && n[r] >= (r > 0 ? NOOK_BEDS : STORE_SPOTS)) r = 0; if (r) n[r]++; }
    want.set(f, r);
  }
  // a full nest keeps two resting littles at most: the rest go where there is room, the nook first (4.3.12)
  if (roam) {
    const home = H.lits.filter(f => !S.party.includes(f.l.id) && !want.get(f)), free = home.filter(f => !stay.has(f.l.id));
    while (home.length > NEST_REST && free.length) {
      const f = free.pop(), r = n['1'] < NOOK_BEDS ? 1 : n['-1'] < STORE_SPOTS ? -1 : 0; if (!r) break;
      n[r]++; want.set(f, r); home.splice(home.indexOf(f), 1);
    }
  }
  for (const f of H.lits) {
    const r = want.get(f);
    if (r && f.room === undefined) { f.x = r < 0 ? -H.baseS : VW + H.baseS; f.y = f.hy; }   // already away when the nest is first drawn
    if (f.room && !r) { f.tx = f.hx; f.ty = f.hy; f.wt = rnd(2, 4); f.y = f.hy; }             // back in from the side it went
    if (r && f.room !== r) { f.trick = null; f.napT = 0; f.rock = 0; }
    f.room = r;
  }
}
/* A little on its way to a room walks off the side of the nest. True while it is away, drawn or not. */
function roomAway(c, f, H, bs, dt, ents) {
  const ex = f.room < 0 ? -bs * 0.9 : VW + bs * 0.9, dx = ex - f.x;
  f.tx = ex; f.ty = f.hy; f.wt = 1; f.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * bs * 1.8); f.y += (f.hy - f.y) * Math.min(1, dt * 2);
  if (Math.abs(ex - f.x) < 1) return true;
  f.hop = Math.abs(Math.sin(T * 9 + f.i)) * bs * 0.07; const look = f.room < 0 ? -1 : 1;
  ents.push({ y: f.y, draw: () => { const b = f.bob; f.bob = 0; drawLittle(c, f, bs * 0.37, 'happy', look); f.bob = b; } });
  return true;
}
/* Go to a room: -1 the store, 0 the nest, 1 the sleeping nook. */
function roomGo(r, quiet) {
  const H = home; if (r === (H.room || 0)) return; H.room = r; H.ptr = null; H.roomPtr = null; ui.tray.hidden = true; H.idleAt = T;
  if (quiet) { H.roomX = r; return; }
  sfx('pick');
  if (r) {
    const id = r < 0 ? 'store' : 'nook', first = !S.rooms; S.rooms = S.rooms || { at: localDay(), seen: {} };
    if (!S.rooms.seen[id]) { S.rooms.seen[id] = true; toast(r < 0 ? 'The store. A jar for every berry in the pantry, the cooking pot\'s treats, and a shelf for keepsakes the nest has no room for.' : 'The sleeping nook. Littles who are resting come here now and then to nap in a hammock.', 4200); }
    if (first) toast('Littles will wander between the rooms now.', 2600);
    save();
  }
}
const roomSteady = () => { const H = home; return (H.roomX || 0) === (H.room || 0); };

/* ---------- the bar at the top: the rooms' names and three dots ---------- */
function drawRoomBar(c) {
  const H = home; H.roomBtns = []; if (!roomsOpen()) return;
  const y = topIn + 8, h = 30, fs = 13, at = H.room || 0;
  c.save(); c.font = '800 ' + fs + 'px ' + getComputedStyle(document.body).fontFamily; c.textBaseline = 'middle';
  // three dots: the store, the nest, the nook
  for (let i = -1; i <= 1; i++) { const on = 1 - Math.min(1, Math.abs(i - H.roomX)); c.fillStyle = on > 0.5 ? 'rgba(255,215,102,' + (0.6 + 0.4 * on).toFixed(2) + ')' : 'rgba(235,228,255,.45)'; c.beginPath(); c.arc(VW / 2 + i * 16, y + h / 2, 3.5 + on * 1.5, 0, TAU); c.fill(); }
  const pill = (go, side) => {
    const label = ROOM_NAME[go], tw = c.measureText(label).width, w = tw + 40, x = side < 0 ? 10 : VW - 10 - w;
    c.fillStyle = 'rgba(26,18,52,.72)'; rrect(c, x, y, w, h, h / 2); c.fill(); c.strokeStyle = 'rgba(255,215,102,.55)'; c.lineWidth = 1.2; rrect(c, x, y, w, h, h / 2); c.stroke();
    c.fillStyle = '#ffd766'; c.textAlign = 'center'; c.fillText(label, x + w / 2 - side * 6, y + h / 2 + 1);
    const ax = side < 0 ? x + 14 : x + w - 14, ay = y + h / 2; c.strokeStyle = '#ffd766'; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(ax - side * 5, ay - 6); c.lineTo(ax + side * 1, ay); c.lineTo(ax - side * 5, ay + 6); c.stroke();
    H.roomBtns.push({ x, y: y - 6, w, h: h + 12, go });
  };
  // once both rooms have been seen, the nest shows them as small round arrows, which leave the sky to the nest (4.3.12)
  const arrow = (go, side) => {
    const r = 15, cx = side < 0 ? 10 + r : VW - 10 - r, cy = y + h / 2;
    c.fillStyle = 'rgba(26,18,52,.72)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,215,102,.55)'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = '#ffd766'; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx - side * 2, cy - 6); c.lineTo(cx + side * 4, cy); c.lineTo(cx - side * 2, cy + 6); c.stroke();
    H.roomBtns.push({ x: cx - 24, y: cy - 24, w: 48, h: 48, go, arrow: true });
  };
  const small = S.rooms && S.rooms.seen && S.rooms.seen.store && S.rooms.seen.nook;
  if (at === 0) { if (small) { arrow(-1, -1); arrow(1, 1); } else { pill(-1, -1); pill(1, 1); } } else if (at < 0) pill(0, 1); else pill(0, -1);
  // in the nest, who is in each room: a small face for each, under its arrow or name
  H.roomFaces = 0;
  if (at === 0 && !H.roomX) for (const r of [-1, 1]) roomLits(r).filter(f => roomThere(f)).slice(0, 4).forEach((f, i) => {
    const x = r < 0 ? 22 + i * 19 : VW - 22 - i * 19, fy = y + h + 18; H.roomFaces++;
    c.save(); c.beginPath(); c.arc(x, fy, 9, 0, TAU); c.fillStyle = 'rgba(26,18,52,.8)'; c.fill(); c.strokeStyle = 'rgba(255,215,102,.4)'; c.lineWidth = 1; c.stroke(); c.clip();
    drawCreature(c, f.L, x, fy + 8, 20, T, { still: true, mood: r > 0 ? 'sleep' : 'idle', look: { x: 0, y: 0 }, noShadow: true }); c.restore();
  });
  c.restore();
}
const roomThere = f => f.room && (f.x < -10 || f.x > VW + 10);   // arrived, not still hopping off the nest
/* Now and then one of the littles in a room peeks in at the edge of the nest, on its room's side; a tap on it goes
   to that room (4.3.12). */
function drawPeek(c, H, bs, dt) {
  H.peekAt = null; if (!S.rooms || H.room || H.roomX || S.pet.asleep || H.carry) { H.peek = null; return; }
  if (!H.peek) {
    H.peekT = (H.peekT === undefined ? PEEK_EVERY / 2 : H.peekT) - dt; if (H.peekT > 0) return; H.peekT = PEEK_EVERY;
    const away = H.lits.filter(roomThere); if (!away.length) return;
    const f = away[Math.floor(Math.random() * away.length)]; H.peek = { id: f.l.id, side: f.room < 0 ? -1 : 1, t: 0 };
  }
  const P = H.peek, f = litOf(P.id); P.t += dt; if (!f || !f.room || P.t > PEEK_TIME) { H.peek = null; return; }
  const u = Math.min(1, P.t / 0.5, (PEEK_TIME - P.t) / 0.5), s = bs * 0.34, x = P.side < 0 ? -s * 0.6 + u * s * 0.85 : VW + s * 0.6 - u * s * 0.85, y = H.gy + H.ry + bs * 0.25;
  c.save(); c.translate(x, y); c.rotate(P.side * 0.3); drawCreature(c, f.L, 0, 0, s, T, { mood: 'happy', look: { x: -P.side, y: 0 } }); c.restore();
  if (u > 0.5) H.peekAt = { x: x - P.side * s * 0.1, y: y - s * 0.4, go: P.side };
}
function roomBtnAt(pt) { const b = (home.roomBtns || []).find(b => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h); return b || null; }

/* ---------- drawing the two rooms beside the nest ---------- */
function drawRooms(c, dt) {
  const H = home; if (!H.roomX && !H.room) { drawRoomBar(c); return; }
  for (const r of [-1, 1]) { const ox = (r - H.roomX) * VW; if (Math.abs(ox) >= VW) continue; c.save(); c.translate(ox, 0); if (r < 0) drawStore(c, H, dt); else drawNook(c, H, dt); c.restore(); }
  drawRoomBar(c);
}
const roomArea = () => { const top = topIn + 48, bot = VH - botIn - 8; return { top, bot, h: bot - top }; };
const roomLits = r => home.lits.filter(f => f.room === r);
function roomWall(c, a, b) { const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
function roomFloor(c, A, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, A.bot - A.h * 0.1); c.quadraticCurveTo(VW / 2, A.bot - A.h * 0.16, VW, A.bot - A.h * 0.1); c.lineTo(VW, VH); c.lineTo(0, VH); c.closePath(); c.fill(); }
function roomSign(c, A, text) {
  const fs = 15; c.save(); c.font = '400 ' + fs + 'px "Mystery Quest", fantasy'; const w = c.measureText(text).width + 30, x = VW / 2 - w / 2, y = A.top - 4;
  c.strokeStyle = '#3d2a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(VW / 2 - w * 0.3, y - 10); c.lineTo(VW / 2 - w * 0.3, y); c.moveTo(VW / 2 + w * 0.3, y - 10); c.lineTo(VW / 2 + w * 0.3, y); c.stroke();
  c.fillStyle = '#8a5f3a'; rrect(c, x, y, w, 26, 6); c.fill(); c.strokeStyle = '#3d2a1c'; c.lineWidth = 1.5; rrect(c, x, y, w, 26, 6); c.stroke();
  c.fillStyle = '#ffe9b8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, VW / 2, y + 14); c.restore();
}
function roomText(c, text, x, y, size, col) { c.save(); c.font = '700 ' + size + 'px ' + getComputedStyle(document.body).fontFamily; c.fillStyle = col || 'rgba(255,240,215,.75)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y); c.restore(); }
function roomZ(c, x, y, s, ph) { for (let k = 0; k < 2; k++) { const u = (T * 0.45 + ph + k * 0.5) % 1; c.fillStyle = 'rgba(200,210,255,' + (0.8 * (1 - u)).toFixed(2) + ')'; c.font = '400 ' + Math.round(s * (0.8 + u * 0.6)) + 'px "Mystery Quest", fantasy'; c.textAlign = 'center'; c.fillText('z', x + u * s * 0.8, y - u * s * 2.2); } }

/* The store: three shelves. Keepsakes the rim has no room for at the top, a jar for each berry in the middle, the
   cooking pot's treats at the bottom, and littles tidying on the floor. */
const STORE_JARS = () => ELS.concat(['star', 'frost']);
function drawStore(c, H, dt) {
  const A = roomArea(), bs = H.baseS; H.storeHits = [];
  roomWall(c, '#3b2618', '#22150d');
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1; for (let x = 18; x < VW; x += 46) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, VH); c.stroke(); }
  glow(c, VW * 0.5, A.top + A.h * 0.1, VW * 0.6, 40, 90, 60, 0.12);
  roomSign(c, A, 'The store');
  const shelf = (y, label) => { c.fillStyle = '#6e4a2c'; c.fillRect(8, y, VW - 16, 9); c.fillStyle = '#4a301b'; c.fillRect(8, y + 9, VW - 16, 4); c.fillStyle = '#3d2a1c'; c.fillRect(20, y + 13, 5, 12); c.fillRect(VW - 25, y + 13, 5, 12); if (label) roomText(c, label, VW / 2, y + 30, 11, 'rgba(255,230,190,.55)'); };
  const y1 = A.top + A.h * 0.24, y2 = A.top + A.h * 0.5, y3 = A.top + A.h * 0.73;
  // keepsakes beyond the rim's eight
  const more = S.keeps.slice(KEEP_MAX), kw = (VW - 40) / Math.max(5, more.length);
  shelf(y1, more.length ? 'Keepsakes' : '');
  if (!more.length) roomText(c, S.keeps.length >= KEEP_MAX ? 'Keepsakes the nest has no room for go here.' : 'Keepsakes go here once the nest\'s rim is full.', VW / 2, y1 - 16, 12);
  more.forEach((k, j) => { const x = 20 + kw * (j + 0.5), y = y1; drawKeep(c, k, x, y, Math.min(bs * 0.1, kw * 0.32), T); H.storeHits.push({ x, y: y - 12, r: Math.max(18, kw * 0.45), k: 'keep', i: KEEP_MAX + j }); });
  // a jar for each berry in the pantry
  const jars = STORE_JARS(), jw = Math.min(44, (VW - 24) / jars.length - 6), jh = jw * 1.3, gap = (VW - 24) / jars.length;
  shelf(y2, 'The pantry');
  jars.forEach((el, j) => {
    const n = S.pantry[el] || 0, x = 12 + gap * (j + 0.5), yb = y2, yt = yb - jh;
    c.fillStyle = 'rgba(200,230,255,' + (n ? 0.16 : 0.07) + ')'; rrect(c, x - jw / 2, yt, jw, jh, jw * 0.22); c.fill();
    for (let b = 0; b < Math.min(n, 3); b++) { const bx = x + (b - 1) * jw * 0.22 * (n > 1 ? 1 : 0), by = yb - jw * 0.3 - (b === 1 ? jw * 0.2 : 0); if (el === 'star') drawThing(c, 'star', bx, by, jw * 0.55, T); else drawItem(c, { k: 'berry', el }, bx, by, jw * 1.0, 0); }
    c.strokeStyle = 'rgba(230,240,255,' + (n ? 0.65 : 0.3) + ')'; c.lineWidth = 1.5; rrect(c, x - jw / 2, yt, jw, jh, jw * 0.22); c.stroke();
    c.fillStyle = '#9a6a3e'; rrect(c, x - jw * 0.4, yt - 5, jw * 0.8, 7, 3); c.fill();
    c.fillStyle = 'rgba(255,248,230,.85)'; rrect(c, x - 11, yt + jh * 0.32, 22, 13, 4); c.fill(); roomText(c, String(n), x, yt + jh * 0.32 + 7, 10, '#3b2618');
    H.storeHits.push({ x, y: yb - jh / 2, r: Math.max(20, jw * 0.6), k: 'jar', el });
  });
  // the cooking pot's treats
  const P = S.pot, have = P ? Object.keys(P.treats || {}).filter(id => P.treats[id] > 0) : [], tw = Math.min(54, (VW - 40) / Math.max(4, have.length));
  shelf(y3, P ? 'Treats' : '');
  if (P && !have.length) roomText(c, 'Treats from the cooking pot go here.', VW / 2, y3 - 14, 12);
  have.forEach((id, j) => { const x = VW / 2 + (j - (have.length - 1) / 2) * tw, s = tw * 0.9; c.save(); c.translate(x - s / 2, y3 - s * 0.72); drawTreatIcon(c, s, id); c.restore(); if (P.treats[id] > 1) roomText(c, '×' + P.treats[id], x + s * 0.36, y3 - s * 0.6, 10); H.storeHits.push({ x, y: y3 - s * 0.3, r: Math.max(18, s * 0.5), k: 'treat', id }); });
  roomFloor(c, A, '#2a1a10');
  // littles tidying on the floor, hopping now and then
  const ls = roomLits(-1), ss = bs * 0.37;
  ls.forEach((f, j) => {
    const x = VW * (0.22 + 0.28 * j), y = A.bot - 4, hop = Math.max(0, Math.sin(T * 2.2 + j * 2.1)) ** 6 * ss * 0.35;
    drawCreature(c, f.L, x, y, ss, T, { mood: (f.moodT || 0) > 0 ? 'happy' : 'idle', lift: hop, look: { x: Math.sin(T * 0.6 + j), y: -0.4 } });
    if (j === 0 && roomHolds(f)) drawItem(c, { k: 'berry', el: f.l.kind }, x + ss * 0.42, y - ss * 0.5 - hop, ss * 0.5, 0);
    H.storeHits.push({ x, y: y - ss * 0.5, r: ss * 0.6, k: 'lit', id: f.l.id }); f.moodT = Math.max(0, (f.moodT || 0) - dt);
  });
}
const roomHolds = f => ELS.includes(f.l.kind);   // a little holding a berry of its own kind

/* The sleeping nook: a round window with the sky outside, and four hammocks hung from hooks. */
function drawNook(c, H, dt) {
  const A = roomArea(), bs = H.baseS, night = H.night; H.nookHits = [];
  roomWall(c, '#2a1f45', '#3d2b4c');
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(0, A.top); c.quadraticCurveTo(VW / 2, A.top - A.h * 0.18, VW, A.top); c.lineTo(VW, 0); c.lineTo(0, 0); c.closePath(); c.fill();
  // the window
  const wr = Math.min(VW * 0.15, A.h * 0.13, 64), wx = VW / 2, wy = A.top + wr + 18;
  c.save(); c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.clip(); const sg = c.createLinearGradient(0, wy - wr, 0, wy + wr); sg.addColorStop(0, H.sky[0]); sg.addColorStop(1, H.sky[1]); c.fillStyle = sg; c.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  if (night > 0.3) { for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,250,235,' + (night * (0.4 + 0.6 * Math.abs(Math.sin(T * (0.6 + i * 0.3) + i)))).toFixed(2) + ')'; c.beginPath(); c.arc(wx + Math.cos(i * 2.4) * wr * 0.75, wy + Math.sin(i * 1.7) * wr * 0.6, 1.2, 0, TAU); c.fill(); } c.fillStyle = '#f2f0ff'; c.beginPath(); c.arc(wx + wr * 0.35, wy - wr * 0.3, wr * 0.22, 0, TAU); c.fill(); }
  else { c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(wx + wr * 0.35, wy - wr * 0.3, wr * 0.2, 0, TAU); c.fill(); }
  c.restore(); c.strokeStyle = '#7b5637'; c.lineWidth = 6; c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(wx - wr, wy); c.lineTo(wx + wr, wy); c.moveTo(wx, wy - wr); c.lineTo(wx, wy + wr); c.stroke();
  // fairy lights along the ceiling
  for (let i = 0; i <= 10; i++) { const u = i / 10, x = u * VW, y = A.top - A.h * 0.02 + Math.sin(u * Math.PI) * -A.h * 0.07 + 10 + Math.sin(u * Math.PI * 5) * 4, hue = [48, 330, 170][i % 3]; glow(c, x, y, 12, hue, 100, 70, 0.5 + 0.25 * Math.sin(T * 2 + i)); c.fillStyle = hsl(hue, 90, 78); c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
  roomFloor(c, A, '#251a33');
  c.fillStyle = 'rgba(255,140,170,.16)'; c.beginPath(); c.ellipse(VW / 2, A.bot - A.h * 0.05, VW * 0.36, A.h * 0.05, 0, 0, TAU); c.fill();
  // four hammocks, two by two; the littles in the nook take them in order
  const ls = roomLits(1), hw = Math.min(VW * 0.38, 180), rows = [A.top + A.h * 0.5, A.top + A.h * 0.8], cols = [VW * 0.27, VW * 0.73], ss = bs * 0.33;
  H.nookRock = H.nookRock || [0, 0, 0, 0];
  for (let i = 0; i < NOOK_BEDS; i++) {
    const x0 = cols[i % 2], y0 = rows[i >> 1], f = ls[i], rock = H.nookRock[i] = Math.max(0, H.nookRock[i] - dt * 0.5), sw = Math.sin(T * 1.1 + i * 1.7) * hw * 0.025 + rock * Math.sin(T * 5) * hw * 0.09;
    const xl = x0 - hw / 2, xr = x0 + hw / 2, yh = y0 - hw * 0.34, sag = hw * 0.24, hue = [330, 190, 48, 270][i];
    c.strokeStyle = '#c9a77a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(xl, yh); c.lineTo(xl + hw * 0.1 + sw, y0); c.moveTo(xr, yh); c.lineTo(xr - hw * 0.1 + sw, y0); c.stroke();
    c.fillStyle = '#d8b16a'; c.beginPath(); c.arc(xl, yh, 3, 0, TAU); c.arc(xr, yh, 3, 0, TAU); c.fill();
    const L = xl + hw * 0.1 + sw, R = xr - hw * 0.1 + sw, M = (L + R) / 2;
    if (f) { const lift = Math.sin(T * 1.4 + i) * 1.2; drawCreature(c, f.L, M, y0 + sag * 0.55 + lift, ss, T, { mood: 'sleep', look: { x: 0, y: 0 }, squash: 0.06 }); roomZ(c, M + ss * 0.4, y0 - ss * 0.5, ss * 0.32, i * 0.37); }
    c.fillStyle = hsl(hue, 55, 52); c.beginPath(); c.moveTo(L, y0); c.quadraticCurveTo(M, y0 + sag * 2, R, y0); c.quadraticCurveTo(M, y0 + sag * (f ? 0.9 : 1.1), L, y0); c.closePath(); c.fill();
    c.strokeStyle = hsl(hue, 70, 78, 0.8); c.lineWidth = 2; for (const k of [0.35, 0.6]) { c.beginPath(); c.moveTo(L + (M - L) * k * 0.4, y0 + sag * k * 0.5); c.quadraticCurveTo(M, y0 + sag * (1.1 + k * 0.6), R - (R - M) * k * 0.4, y0 + sag * k * 0.5); c.stroke(); }
    c.strokeStyle = hsl(hue, 45, 30); c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, y0); c.quadraticCurveTo(M, y0 + sag * 2, R, y0); c.stroke();
    H.nookHits.push({ x: M, y: y0 + sag * 0.5, rx: hw * 0.45, ry: sag * 1.4 + ss * 0.4, i, id: f ? f.l.id : null });
  }
  H.hallHit = null; drawHallWall(c, H, (rows[0] + hw * 0.27 + rows[1] - hw * 0.34) / 2 - Math.min(28, VW / 12) * 0.62, A);   // the hall of forms (4.2.5)
  if (!ls.length) roomText(c, 'Littles who are resting come here to nap now and then.', VW / 2, A.bot - A.h * 0.05, 12);
  drawElderChair(c, H, A, dt);   // the elder's own chair (4.3.12)
  if (night > 0.5) { c.fillStyle = 'rgba(8,5,26,' + (0.25 * night).toFixed(2) + ')'; c.fillRect(0, 0, VW, VH); }
}

/* ---------- touch in the rooms ---------- */
// In a room every touch is the room's: a tap on something there, a name at the top, or a swipe back to the nest.
function roomDown(pt) {
  const H = home; if (!H.room) return false;
  H.idleAt = T; H.roomPtr = { x0: pt.x, y0: pt.y, x: pt.x, y: pt.y, moved: 0, btn: roomBtnAt(pt) }; return true;
}
function roomMove(pt) { const q = home.roomPtr; if (!q) return false; q.moved += Math.hypot(pt.x - q.x, pt.y - q.y); q.x = pt.x; q.y = pt.y; return true; }
function roomUp() {
  const H = home, q = H.roomPtr; H.roomPtr = null; if (!q) return false; const dx = q.x - q.x0, dy = q.y - q.y0, r = H.room;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (r < 0 ? dx < 0 : dx > 0) roomGo(0); return true; }   // the nest lies the other way
  if (q.moved > 14) return true;
  if (q.btn) { roomGo(q.btn.go); return true; }
  if (roomSteady()) roomTap({ x: q.x, y: q.y }); return true;
}
// From the nest, a room's name at the top: a tap, or a swipe from it towards the middle of the screen.
function roomFromNest(q) {
  const go = q.hit.go, s = q.path[0], dx = q.x - s.x;
  if (q.moved <= 12 || (go < 0 ? dx > 40 : dx < -40)) roomGo(go);
}
function roomTap(pt) {
  const H = home;
  if (H.room < 0) {
    const h = (H.storeHits || []).find(o => Math.hypot(pt.x - o.x, pt.y - o.y) < o.r); if (!h) return;
    if (h.k === 'keep') keepStory(h.i);
    else if (h.k === 'jar') { const n = S.pantry[h.el] || 0, name = h.el === 'star' ? 'Starfruit' : h.el === 'frost' ? FROST.name : BERRY[h.el]; sfx('tinkle'); toast(name + ': ' + n + ' in the pantry.' + (n && (h.el === 'star' || h.el === 'frost' || ELS.includes(h.el)) ? ' Open Feed in the nest to use ' + (n === 1 ? 'it' : 'them') + '.' : ''), 2800); }
    else if (h.k === 'treat') { const R = RECIPES[h.id] || MUSH; sfx('tinkle'); toast(R.name + '. Open Feed in the nest, then Cooking pot, to give it to ' + S.pet.name + '.', 3200); }
    else if (h.k === 'lit') { const f = litOf(h.id); if (!f) return; f.moodT = 1.2; sfx('chirp'); burst(pt.x, pt.y - 20, 8, 330, { kind: 'heart', v: 80, size: 4, life: 0.9 }); toast(f.l.name + ' is tidying the shelves.', 2200); }
    return;
  }
  const hh = H.hallHit; if (hh && pt.x >= hh.x && pt.x <= hh.x + hh.w && pt.y >= hh.y && pt.y <= hh.y + hh.h) { sfx('chirp'); openHall(); return; }
  const ch = H.elderChair; if (ch && ((pt.x - ch.x) / ch.rx) ** 2 + ((pt.y - ch.y) / ch.ry) ** 2 < 1) { elderTap(); burst(pt.x, pt.y - 20, 8, 330, { kind: 'heart', v: 70, size: 4, life: 1 }); return; }
  const h = (H.nookHits || []).find(o => ((pt.x - o.x) / o.rx) ** 2 + ((pt.y - o.y) / o.ry) ** 2 < 1); if (!h) return;
  H.nookRock[h.i] = 1; sfx('purr');
  if (h.id) { const f = litOf(h.id); burst(pt.x, pt.y - 20, 8, 330, { kind: 'heart', v: 70, size: 4, life: 1 }); toast((f ? f.l.name : 'It') + ' is napping. The hammock rocks gently.', 2400); }
  else toast('An empty hammock. Littles who are resting come here to nap now and then.', 2800);
}
