/* ===== Village builds (section 4.4.22): the well, the bakery, the workshop and the bandstand =====
   Bought with stardust once the village is open. Each gives the village a job, done when it is tapped: the well a cool
   drink once a day (Rest), the bandstand a tune once a day (Joy), the workshop a tool once a week, and the bakery sells
   the cooking pot's treats from the recipes you know. Saved in `village`: `builds` (ids bought) and `used` (the day or
   week each was last used). */
const VBUILDS = {
  well: { name: 'The well', price: 100, does: 'Once a day, a cool drink from the well: Rest goes up by 30.', at: [0.1, 0.1] },
  bakery: { name: 'The bakery', price: 150, does: 'Sells treats from the cooking pot\'s recipes you know, ' + 20 + ' stardust each.', at: [0.37, 0.04] },
  workshop: { name: 'The workshop', price: 180, does: 'Makes a tool once a week: a lantern, a key, a scare-bell and a seed, in turn.', at: [0.63, 0.04] },
  bandstand: { name: 'The bandstand', price: 200, does: 'Once a day, the littles play a tune: Joy fills to the top.', at: [0.9, 0.1] }
};
const VBUILD_IDS = Object.keys(VBUILDS), BAKE_PRICE = 20, SHOP_TOOLS = ['lantern', 'key', 'bell', 'seed'];
const vbuilt = id => !!(S.village && S.village.builds && S.village.builds.includes(id));
function ensureVBuilds() { const v = ensureVillage(); v.builds = v.builds || []; v.used = v.used || {}; return v; }
function openVillageBuilds() {
  const v = ensureVBuilds();
  const row = id => { const B = VBUILDS[id], has = vbuilt(id), poor = S.dust < B.price;
    return '<div class="card' + (has ? '' : poor ? ' off' : '') + '"><canvas data-ic="vbuild:' + id + '" data-size="48"></canvas><div class="tx"><strong>' + B.name + '</strong><small>' + esc(B.does) + '</small></div>' + (has ? '<span class="dim">Built</span>' : '<button' + btnAttrs('', poor ? B.name + ' costs ✦ ' + B.price + ', and you have ✦ ' + S.dust + '.' : '') + ' data-do="buy" data-id="' + id + '">✦ ' + B.price + '</button>') + '</div>'; };
  openSheet('<div class="potsheet"><h2>Village builds</h2><p class="dim">Each build gives the village a job. Tap it in the village to use it. You have ✦ ' + S.dust + '.</p>' + VBUILD_IDS.map(row).join('') + '<div class="btns"><button class="btn main" data-do="ok">Close</button></div></div>', {
    ok: closeSheet,
    buy: d => { const B = VBUILDS[d.id]; if (!B || vbuilt(d.id) || S.dust < B.price) return; S.dust -= B.price; v.builds.push(d.id); sfx('buy'); save(); updateHud(); openVillageBuilds(); toast(B.name + ' is built. Tap it in the village to use it.', 3600); }
  });
}
const shopWeek = () => Math.floor(localDay() / 7);
function useBuild(id) {
  const v = ensureVBuilds(), p = S.pet, B = VBUILDS[id], day = localDay();
  if (id === 'well') {
    if (v.used.well === day) { toast('The bucket is drying. The well has another drink tomorrow.'); return; }
    v.used.well = day; p.rest = Math.min(100, p.rest + 30); sfx('wave'); toast(p.name + ' has a cool drink from the well. Rest goes up by 30.', 3200);
  } else if (id === 'bandstand') {
    if (v.used.band === day) { toast('The littles have played today. Come back tomorrow for another tune.'); return; }
    v.used.band = day; p.joy = 100; sfx('note'); toast('The littles play a tune at the bandstand. ' + p.name + '\'s Joy is full.', 3200);
  } else if (id === 'workshop') {
    const wk = shopWeek(); if (v.used.shop === wk) { toast('The workshop is busy on next week\'s tool.'); return; }
    v.used.shop = wk; v.made = (v.made || 0) + 1; const t = SHOP_TOOLS[(v.made - 1) % SHOP_TOOLS.length]; const nm = giveThing('tool:' + t); sfx('buy'); toast('The workshop made ' + nm.toLowerCase().replace(/^(?!a |an )/, 'a ') + ' for you.', 3600);
  } else if (id === 'bakery') { openBakery(); return; }
  save(); updateHud();
}
function openBakery(msg) {
  const P = ensurePot(), known = P.known.filter(id => RECIPES[id]);
  openSheet('<div class="potsheet"><h2>The bakery</h2><p class="dim">Treats from the recipes you know, ' + BAKE_PRICE + ' stardust each. They go with your treats in the cooking pot. You have ✦ ' + S.dust + '.</p>' + (msg ? '<p class="note">' + msg + '</p>' : '') +
    known.map(id => '<div class="card' + (S.dust < BAKE_PRICE ? ' off' : '') + '"><canvas data-ic="treat:' + id + '" data-size="44"></canvas><div class="tx"><strong>' + esc(RECIPES[id].name) + (P.treats[id] ? ' · ' + P.treats[id] + ' kept' : '') + '</strong><small>' + esc(RECIPES[id].does) + '</small></div><button' + btnAttrs('', S.dust < BAKE_PRICE ? 'A treat costs ✦ ' + BAKE_PRICE + ', and you have ✦ ' + S.dust + '.' : '') + ' data-do="buy" data-id="' + id + '">✦ ' + BAKE_PRICE + '</button></div>').join('') +
    '<div class="btns"><button class="btn main" data-do="ok">Close</button></div></div>', {
    ok: closeSheet,
    buy: d => { if (!RECIPES[d.id] || !P.known.includes(d.id) || S.dust < BAKE_PRICE) return; S.dust -= BAKE_PRICE; P.treats[d.id] = (P.treats[d.id] || 0) + 1; sfx('buy'); save(); updateHud(); openBakery(esc(RECIPES[d.id].name) + ' is yours.'); }
  });
}
// where a build stands in the village, along the back of the ground
function vbuildSpot(id) { const G = villageGround(), [fx, fy] = VBUILDS[id].at; return { x: G.x0 + fx * G.w, y: G.y0 + fy * G.h }; }
function drawVBuild(c, id, x, y, s, t) {
  c.save(); c.lineJoin = 'round';
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.1, 0, 0, TAU); c.fill();
  if (id === 'well') {
    c.fillStyle = '#8f8aa6'; c.fillRect(x - s * 0.32, y - s * 0.34, s * 0.64, s * 0.34); c.strokeStyle = '#5a5470'; c.lineWidth = 1.5; c.strokeRect(x - s * 0.32, y - s * 0.34, s * 0.64, s * 0.34);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - s * 0.32, y - s * 0.12 * (i + 1)); c.lineTo(x + s * 0.32, y - s * 0.12 * (i + 1)); c.stroke(); }
    c.fillStyle = '#3b6fb0'; c.beginPath(); c.ellipse(x, y - s * 0.34, s * 0.3, s * 0.07, 0, 0, TAU); c.fill();
    c.fillStyle = '#6d4a3a'; c.fillRect(x - s * 0.3, y - s * 0.85, s * 0.05, s * 0.52); c.fillRect(x + s * 0.25, y - s * 0.85, s * 0.05, s * 0.52);
    c.fillStyle = '#c0533f'; c.beginPath(); c.moveTo(x - s * 0.45, y - s * 0.78); c.lineTo(x, y - s * 1.05); c.lineTo(x + s * 0.45, y - s * 0.78); c.closePath(); c.fill();
  } else if (id === 'bandstand') {
    c.fillStyle = '#e8dcc8'; c.beginPath(); c.ellipse(x, y - s * 0.08, s * 0.5, s * 0.13, 0, 0, TAU); c.fill(); c.fillStyle = '#c9b89c'; c.fillRect(x - s * 0.5, y - s * 0.08, s, s * 0.08);
    c.fillStyle = '#f4efe6'; for (const dx of [-0.4, -0.13, 0.13, 0.4]) c.fillRect(x + dx * s - s * 0.025, y - s * 0.72, s * 0.05, s * 0.64);
    c.fillStyle = '#7a5ac8'; c.beginPath(); c.moveTo(x - s * 0.56, y - s * 0.7); c.quadraticCurveTo(x, y - s * 1.15, x + s * 0.56, y - s * 0.7); c.closePath(); c.fill();
    c.fillStyle = '#ffd36b'; c.font = 'bold ' + Math.round(s * 0.22) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('♪', x + Math.sin(t * 2) * s * 0.1, y - s * 1.12 - Math.abs(Math.sin(t * 2)) * s * 0.06);
  } else {
    drawCottage(c, x, y, s * 0.8, id === 'bakery' ? 28 : 210, true);
    const sx = x + s * 0.34, sy = y - s * 0.62; c.fillStyle = '#f4e3c0'; c.strokeStyle = '#6d4a3a'; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, sy, s * 0.13, 0, TAU); c.fill(); c.stroke();
    if (id === 'bakery') { c.fillStyle = '#c98a4a'; c.beginPath(); c.ellipse(sx, sy, s * 0.08, s * 0.05, 0, 0, TAU); c.fill(); }
    else { c.strokeStyle = '#5a6a80'; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, s * 0.06, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.moveTo(sx + Math.cos(a) * s * 0.06, sy + Math.sin(a) * s * 0.06); c.lineTo(sx + Math.cos(a) * s * 0.1, sy + Math.sin(a) * s * 0.1); c.stroke(); } }
  }
  c.restore();
}
// in the village: each build drawn at its place, with a spot to tap
function villageBuildEnts(c, ents, s) {
  if (!S.village || !S.village.builds) return;
  for (const id of S.village.builds) {
    const p = vbuildSpot(id), bs = s * 0.62; VL.spots.push({ kind: 'build', id, x: p.x, y: p.y - bs * 0.4, r: bs * 0.5 });
    ents.push({ y: p.y - 40, draw: () => { drawVBuild(c, id, p.x, p.y, bs, T); villageLabel(c, p.x, p.y + 10, VBUILDS[id].name); } });
  }
}
