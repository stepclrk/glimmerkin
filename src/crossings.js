/* ===== Crossings (section 4.4.31): a broken bridge and a swamp, rolled by the generator (crossingsFor in core.js) =====
   A broken bridge is the only way on until every plank lying on this side of it is found; tapping it then mends it.
   A swamp looks the same all over: some tiles are firm ground and some deep water. Tapping a tile next to the
   Glimmerkin tests it. Firm ground can be stood on; deep water cannot, and nothing is lost by testing. Deep water
   sends up bubbles now and then, and a Tide little tells the tiles beside the Glimmerkin without testing. */
const CROSSING = {
  bridge: { name: 'Bridge', title: 'A broken bridge', text: 'The bridge on the way to the portal is broken. Its planks lie about on this side of it. Find them all, then tap the bridge to mend it.' },
  swamp: { name: 'Swamp', title: 'A swamp', text: 'A swamp looks the same all over, but some of it is firm ground and some is deep water. Tap a tile next to your Glimmerkin to test it. Nothing is lost by testing. Deep water sends up bubbles now and then, and a Tide little can tell the tiles beside you.' }
};
const crossingsOpen = () => unlocked('crossings');
function crossStart(q) {
  const w = q.world, ids = [];
  if (w.bridge) { q.planks = 0; q.bridgeOpen = false; ids.push('bridge'); }
  if (w.swamp) { q.bogSeen = {}; w.cells.forEach((c, k) => { if (c.bog && !bogHidden(c)) q.bogSeen[k] = 1; }); q.wader = q.lits.some(f => f.kinds.includes('tide')); bogLook(q); ids.push('swamp'); }
  // told once each, after the rule's and the weather's own first words
  let at = q.wx ? 7200 : 2400;
  for (const id of ids) if (!S.j.crossTold[id]) {
    S.j.crossTold[id] = 1;
    // never over a sheet or over other words on screen: it waits its turn
    const tell = () => { if (Q !== q || scene !== 'quest' || q.done) return; if (!ui.sheet.hidden || ui.toast.classList.contains('on')) return setTimeout(tell, 1200); toast(CROSSING[id].text, 5200); };
    setTimeout(tell, at); at += 5600;
  }
}
const planksLeft = q => q.world.planks.length - q.planks;
const crossName = q => [q.world.bridge ? (q.bridgeOpen ? 'Bridge mended' : 'Planks ' + q.planks + ' of ' + q.world.planks.length) : '', q.world.swamp ? CROSSING.swamp.name : ''].filter(Boolean).join(' · ');
function crossText(q) { return ['bridge', 'swamp'].filter(id => q.world[id]).map(id => '<h3>' + CROSSING[id].title + '</h3><p>' + esc(CROSSING[id].text) + '</p>').join(''); }
function openCrossing() { if (!Q || !crossName(Q)) return; openSheet('<h2>On the way</h2>' + crossText(Q) + '<div class="btns"><button class="btn main" data-do="ok">Got it</button></div>', { ok: closeSheet }); }
function plankFound(q, mx, my) {
  q.planks++; const left = planksLeft(q);
  floatText(mx, my, left ? 'A plank' : 'The last plank', '#e8c58a'); burst(mx, my, 10, 32, { v: 90 }); sfx('pick'); updateRuleChip();
  toast(left ? 'A plank for the broken bridge. ' + left + ' more to find.' : 'That is every plank. Tap the broken bridge to mend it.', 3200);
}
// a Tide little tells the swamp tiles beside the Glimmerkin
function bogLook(q) {
  if (!q.bogSeen || !q.wader) return; const w = q.world;
  for (const [dx, dy] of DIRS) { const x = q.px + dx, y = q.py + dy; if (x < 0 || y < 0 || x >= w.W || y >= w.H) continue; const k = y * w.W + x; if (w.cells[k].bog) q.bogSeen[k] = 1; }
}
// a tap on a broken bridge or an untested swamp tile; true when the tap was for one of them
function crossTap(q, k, c, prev) {
  const w = q.world, [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  if (c.t === 'bridge' && !q.bridgeOpen) {
    const left = planksLeft(q);
    if (left) { toast('A broken bridge. ' + (q.planks ? left + ' more plank' + (left > 1 ? 's' : '') + ' to find' : 'Find its ' + (left > 1 ? left + ' planks' : 'plank')) + ' on this side to mend it.', 3200); sfx('no'); return true; }
    if (nearIn(w, prev, x, y) < 0) { toast('No way to the bridge yet.'); sfx('no'); return true; }
    q.bridgeOpen = true; q.mendT = T; burst(mx, my, 22, 32, { kind: 'star', v: 130, size: 5 }); sfx('gate'); toast('The bridge is mended.', 2400); updateRuleChip(); walkTo(k); return true;
  }
  if (c.bog && q.bogSeen && !q.bogSeen[k]) {
    if (Math.abs(x - q.px) + Math.abs(y - q.py) !== 1 || q.walking) { toast('Swamp. Stand next to a tile, then tap it to test the ground.', 2800); sfx('no'); return true; }
    q.bogSeen[k] = 1; q.bogTests = (q.bogTests || 0) + 1;
    if (c.t === 'floor') { burst(mx, my, 8, 110, { v: 60 }); floatText(mx, my, 'Firm ground', '#c9f7d0'); sfx('step'); walkTo(k); }
    else { burst(mx, my, 14, 190, { v: 110, size: 4 }); floatText(mx, my, 'Deep water', '#9fd8ff'); sfx('wave'); q.petHop = 0.12; setTimeout(() => { if (Q === q) q.petHop = 0; }, 160); }
    return true;
  }
  return false;
}
/* ----- drawing ----- */
function drawBridge(c, X, Y, s, t, open, across, since) {
  c.save(); const g = c.createLinearGradient(X, Y, across ? X : X + s, across ? Y + s : Y);
  g.addColorStop(0, '#0d0a18'); g.addColorStop(0.5, '#1c1630'); g.addColorStop(1, '#0d0a18'); c.fillStyle = g; c.fillRect(X, Y, s, s);
  c.fillStyle = 'rgba(120,150,220,.10)'; for (let i = 0; i < 3; i++) { const u = (t * 0.12 + i / 3) % 1; c.fillRect(across ? X + s * 0.08 : X + s * u, across ? Y + s * u : Y + s * 0.08, across ? s * 0.84 : 2, across ? 2 : s * 0.84); }
  c.translate(X + s / 2, Y + s / 2); if (!across) c.rotate(Math.PI / 2);   // drawn running left to right, turned for a bridge running down
  c.strokeStyle = '#8a6a44'; c.lineWidth = Math.max(1.5, s * 0.035); c.lineCap = 'round';
  for (const y of [-0.24, 0.24]) { c.beginPath(); c.moveTo(-s / 2, y * s); c.quadraticCurveTo(0, y * s + s * 0.05, s / 2, y * s); c.stroke(); }
  const pop = open && since !== undefined ? Math.min(1, (t - since) / 0.5) : 1;
  for (let i = 0; i < 5; i++) {
    const px = (-0.4 + i * 0.2) * s, there = open || i === 0 || i === 4;
    if (there) { const grow = open && i > 0 && i < 4 ? pop : 1; c.fillStyle = i % 2 ? '#b98a55' : '#c99a62'; c.strokeStyle = '#5c4026'; c.lineWidth = Math.max(1, s * 0.02); c.save(); c.translate(px, 0); if (!open) c.rotate(i ? -0.16 : 0.12); c.scale(1, grow); rrect(c, -s * 0.07, -s * 0.3, s * 0.14, s * 0.6, s * 0.03); c.fill(); c.stroke(); c.restore(); }
    else { c.strokeStyle = 'rgba(232,197,138,.4)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.strokeRect(px - s * 0.07, -s * 0.3, s * 0.14, s * 0.6); c.setLineDash([]); }
  }
  c.restore();
}
// state: 0 not tested, 1 firm ground, 2 deep water
function drawBog(c, X, Y, s, t, state, k, deep) {
  c.save(); c.beginPath(); c.rect(X, Y, s, s); c.clip();
  c.fillStyle = state === 2 ? '#10302f' : '#24493a'; c.fillRect(X, Y, s, s);
  c.strokeStyle = state === 2 ? 'rgba(150,220,220,.16)' : 'rgba(190,230,170,.16)'; c.lineWidth = Math.max(1, s * 0.025);
  for (let i = 0; i < 3; i++) { const yy = Y + s * (0.22 + i * 0.28), ph = t * 0.9 + k * 1.7 + i * 2.1; c.beginPath(); c.moveTo(X, yy + Math.sin(ph) * s * 0.02); c.quadraticCurveTo(X + s / 2, yy + Math.cos(ph) * s * 0.06, X + s, yy + Math.sin(ph + 1) * s * 0.02); c.stroke(); }
  if (state === 1) {   // a tussock to stand on
    c.fillStyle = '#3d2f1e'; c.beginPath(); c.ellipse(X + s / 2, Y + s * 0.6, s * 0.4, s * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = '#6f9a4a'; c.beginPath(); c.ellipse(X + s / 2, Y + s * 0.54, s * 0.38, s * 0.27, 0, 0, TAU); c.fill();
    c.strokeStyle = '#a8d070'; c.lineWidth = Math.max(1, s * 0.03); c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const gx = X + s * (0.3 + ((k * 7 + i * 5) % 9) / 20), gy = Y + s * (0.44 + ((k * 3 + i * 4) % 7) / 28); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + s * 0.03, gy - s * 0.1); c.stroke(); }
  } else if (state === 0) {   // reeds and a lily pad, the same on firm ground and deep water
    c.fillStyle = 'rgba(120,170,90,.55)'; c.beginPath(); c.ellipse(X + s * (0.3 + (k % 5) * 0.09), Y + s * (0.34 + (k % 3) * 0.16), s * 0.12, s * 0.08, 0, 0.5, TAU); c.fill();
    c.strokeStyle = 'rgba(150,190,110,.7)'; c.lineWidth = Math.max(1, s * 0.03); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const gx = X + s * (0.62 + i * 0.07 - (k % 4) * 0.1), gy = Y + s * 0.8; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.sin(t * 1.3 + i + k) * s * 0.02, gy - s * (0.2 + i * 0.05)); c.stroke(); }
    if (deep) { const u = (t * 0.22 + (k * 0.377) % 1) % 1; if (u < 0.2) { const v = u / 0.2; c.strokeStyle = 'rgba(220,245,240,' + (0.75 * (1 - v)) + ')'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(X + s * (0.38 + i * 0.12), Y + s * (0.6 - v * 0.3 - i * 0.05), s * (0.025 + 0.015 * i), 0, TAU); c.stroke(); } } }
  } else { c.strokeStyle = 'rgba(160,225,230,.3)'; c.lineWidth = 1.2; const u = (t * 0.4 + k * 0.31) % 1; c.beginPath(); c.ellipse(X + s / 2, Y + s / 2, s * (0.12 + 0.2 * u), s * (0.07 + 0.12 * u), 0, 0, TAU); c.stroke(); }
  c.restore();
}
function drawPlank(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.35); c.fillStyle = '#c99a62'; c.strokeStyle = '#5c4026'; c.lineWidth = Math.max(1, s * 0.03); c.lineJoin = 'round';
  rrect(c, -s * 0.28, -s * 0.08, s * 0.56, s * 0.16, s * 0.03); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(92,64,38,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.2, -s * 0.02); c.lineTo(s * 0.18, -s * 0.02); c.moveTo(-s * 0.14, s * 0.035); c.lineTo(s * 0.22, s * 0.035); c.stroke();
  c.fillStyle = '#5c4026'; for (const px of [-0.22, 0.22]) { c.beginPath(); c.arc(px * s, 0, s * 0.018, 0, TAU); c.fill(); }
  c.restore();
}
