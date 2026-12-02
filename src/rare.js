/* ===== Hidden littles and the Littles book (4.3.9) ===== */
/* Each kind of little has three rare forms, and any little may hatch shimmering. Which form an egg hatches is decided
   by when and where it hatches: under the nest's weather, at night, or while the Glimmerkin is the Mythic of the
   little's own element. The Littles book in the journal shows every form, the ones not yet hatched as silhouettes with
   a riddle. A rare form is a look and a name only: it changes nothing in quests. The little keeps `rare` (the form's
   id); `j.book` keeps every form ever hatched. */
const NIGHT_HOURS = h => h >= 21 || h < 5;
const RARE = {
  ember: [
    { id: 'golden', name: 'Golden', when: 'mythic', riddle: 'Hatches when the sun itself watches over the nest.', hue: 44, sat: 92, deco: 'sun' },
    { id: 'coal', name: 'Coal', when: 'night', riddle: 'Hatches when the fire burns low and the stars are out.', hue: 12, sat: 22, deco: 'embers' },
    { id: 'frost', name: 'Frost', when: 'snow', riddle: 'Hatches where it is coldest, though it is born of fire.', hue: 196, sat: 60, deco: 'frost' }],
  tide: [
    { id: 'crested', name: 'Crested', when: 'mythic', riddle: 'Hatches when the one who calls the tides is near.', hue: 186, sat: 80, deco: 'wave' },
    { id: 'moonlit', name: 'Moonlit', when: 'night', riddle: 'Hatches when the moon pulls on the sea.', hue: 236, sat: 52, deco: 'moon' },
    { id: 'rain', name: 'Rain', when: 'rain', riddle: 'Hatches when the sky is wetter than the sea.', hue: 205, sat: 66, deco: 'drops' }],
  stone: [
    { id: 'crystal', name: 'Crystal', when: 'mythic', riddle: 'Hatches beside a heart of stone and crystal.', hue: 278, sat: 52, deco: 'crystal' },
    { id: 'mossy', name: 'Mossy', when: 'rain', riddle: 'Hatches where rain lets the moss grow.', hue: 105, sat: 40, deco: 'moss' },
    { id: 'snowcap', name: 'Snowcap', when: 'snow', riddle: 'Hatches like a mountain, under snow.', hue: 215, sat: 20, deco: 'frost' }],
  bloom: [
    { id: 'crowned', name: 'Crowned', when: 'mythic', riddle: 'Hatches when a crown of flowers watches over the nest.', hue: 330, sat: 72, deco: 'petals' },
    { id: 'dewy', name: 'Dewy', when: 'rain', riddle: 'Hatches when every leaf is wet.', hue: 160, sat: 62, deco: 'drops' },
    { id: 'rainbow', name: 'Rainbow', when: 'rainbow', riddle: 'Hatches under the arch that follows the rain.', hue: 300, sat: 70, deco: 'rainbow' }],
  gale: [
    { id: 'sky', name: 'Sky', when: 'mythic', riddle: 'Hatches when great wings keep the nest aloft.', hue: 200, sat: 74, deco: 'stars' },
    { id: 'gusty', name: 'Gusty', when: 'wind', riddle: 'Hatches when the wind howls round the nest.', hue: 170, sat: 36, deco: 'swirl' },
    { id: 'moth', name: 'Moonmoth', when: 'night', riddle: 'Hatches when moths come out to dance.', hue: 262, sat: 46, deco: 'moon' }],
  glow: [
    { id: 'star', name: 'Star', when: 'mythic', riddle: 'Hatches when a lantern of stars shines over the nest.', hue: 52, sat: 96, deco: 'stars' },
    { id: 'midnight', name: 'Midnight', when: 'night', riddle: 'Hatches in the darkest hours, and lights them.', hue: 248, sat: 62, deco: 'moon' },
    { id: 'prism', name: 'Prism', when: 'rainbow', riddle: 'Hatches where light splits into colours.', hue: 180, sat: 80, deco: 'rainbow' }]
};
const SHIMMER = { id: 'shimmer', name: 'Shimmering', riddle: 'Hatches only by luck: about one egg in forty.', deco: 'shimmer' }, SHIMMER_ODDS = 1 / 40;
function rareOf(kind, id) { return id === 'shimmer' ? SHIMMER : (RARE[kind] || []).find(f => f.id === id) || null; }
function rareName(l) { const f = l.rare && rareOf(l.kind, l.rare); return f ? f.name + ' ' + KINDS[l.kind].species : KINDS[l.kind].species; }
/* What is true at the nest right now, for each condition. */
function rareNow() {
  const sky = nestSkyNow();
  return { mythic: S.pet.form || null, night: NIGHT_HOURS(new Date().getHours()), rain: sky === 'rain', snow: sky === 'snow', wind: sky === 'wind', rainbow: sky === 'rainbow' };
}
/* The form an egg of this kind hatches into now: the Mythic's first, then the weather's, then night's; else, by luck,
   shimmering. */
function rareFor(kind, now, luck) {
  const fs = RARE[kind] || [], order = ['mythic', 'rainbow', 'snow', 'rain', 'wind', 'night'];
  for (const w of order) { const f = fs.find(x => x.when === w); if (!f) continue; if (w === 'mythic' ? now.mythic === kind : now[w]) return f.id; }
  return luck < SHIMMER_ODDS ? 'shimmer' : null;
}
function bookIds() { const ids = []; for (const k of Object.keys(KINDS)) { ids.push(k + ':'); RARE[k].forEach(f => ids.push(k + ':' + f.id)); ids.push(k + ':shimmer'); } return ids; }
function bookSeen(l) { S.j.book = S.j.book || {}; S.j.book[l.kind + ':' + (l.rare || '')] = true; }
/* After a hatch: give the little its form, write it in the book, and say so. */
function rareHatch(l) {
  const id = rareFor(l.kind, rareNow(), RNG(((l.seed || 1) * 11 + 5) % 2147483646 + 1).f()); if (id) l.rare = id;   // luck comes from the little's own seed, so nothing draws on Math.random
  const was = S.j.book && S.j.book[l.kind + ':' + (id || '')]; bookSeen(l);
  return id ? '<p><b>A rare one!</b> ' + esc(l.name) + ' is a ' + esc(rareName(l)) + (was ? '.' : ', new in the Littles book.') + '</p>' : '';
}
function rareLook(L, kind, id) {
  const f = rareOf(kind, id); if (!f) return L; L.rare = id; L.deco = f.deco;
  if (f.hue !== undefined) { L.hue = f.hue + (L.hue % 7) - 3; L.sat = f.sat; }
  if (id === 'shimmer') L.marks = (L.marks || []).concat('shimmer');
  return L;
}
/* The Littles book: every form of every kind, those not yet hatched as a silhouette and a riddle. */
function bookJournal() {
  const b = S.j.book || {}, ids = bookIds(), n = ids.filter(i => b[i]).length;
  const cell = i => { const [k, r] = i.split(':'), f = r ? rareOf(k, r) : null, seen = b[i];
    return '<div class="cell' + (seen ? '' : ' unk') + '"><canvas data-ic="lbook:' + k + ':' + (r || '-') + ':' + (seen ? 1 : 0) + '" data-size="44"></canvas><span>' + (seen ? esc(f ? f.name + ' ' + KINDS[k].species : KINDS[k].species) : '?') + '</span>' + (!seen && f ? '<em>' + esc(f.riddle) + '</em>' : '') + '</div>'; };
  return '<h3>The Littles book · ' + n + ' of ' + ids.length + '</h3><p class="dim">Rare littles hatch from eggs warmed at the right time. The riddles say when.</p><div class="grid">' + ids.map(cell).join('') + '</div>';
}
function drawBookIcon(c, kind, r, seen, m, size) {
  const L = rareLook(lookFor(kind, 4000 + Object.keys(KINDS).indexOf(kind) * 17), kind, r === '-' ? null : r);
  if (seen) { drawCreature(c, L, m, size * 0.93, size * 0.54, 0, { still: true, noShadow: true, glow: 0.2 }); return; }
  L.deco = null; L.marks = []; drawCreature(c, L, m, size * 0.93, size * 0.54, 0, { still: true, noShadow: true, glow: 0 });
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#2a2046'; c.fillRect(0, 0, size * 2, size * 2); c.restore();
}
/* The extra bits a rare form wears. */
function drawRare(c, L, G) {
  const { cx, cy, w, h, s, t, lw, still } = G, d = L.deco, tt = still ? 0 : t; if (!d || d === 'shimmer') return;
  c.save(); c.lineWidth = lw;
  if (d === 'sun') { for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 9; c.strokeStyle = 'rgba(255,214,90,.9)'; c.lineWidth = lw * 1.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * w * 1.05, cy - h * 0.2 + Math.sin(a) * h * 1.05); c.lineTo(cx + Math.cos(a) * w * 1.32, cy - h * 0.2 + Math.sin(a) * h * 1.32); c.stroke(); } }
  else if (d === 'embers') { for (let i = 0; i < 5; i++) { const u = (tt * 0.4 + i / 5) % 1; glow(c, cx + Math.sin(i * 2.3 + tt) * w * 0.8, cy - h * (0.4 + u * 1.2), s * 0.07, 24, 100, 60, 0.9 * (1 - u)); c.fillStyle = 'rgba(255,140,60,' + (1 - u) + ')'; c.beginPath(); c.arc(cx + Math.sin(i * 2.3 + tt) * w * 0.8, cy - h * (0.4 + u * 1.2), s * 0.025, 0, TAU); c.fill(); } }
  else if (d === 'frost') { c.fillStyle = 'rgba(245,252,255,.95)'; c.strokeStyle = 'rgba(160,200,230,.9)'; for (let i = -2; i <= 2; i++) { const x = cx + i * w * 0.22, y = cy - h * (0.92 - Math.abs(i) * 0.08); c.beginPath(); c.moveTo(x - s * 0.05, y + s * 0.03); c.lineTo(x, y - s * 0.09); c.lineTo(x + s * 0.05, y + s * 0.03); c.closePath(); c.fill(); c.stroke(); } }
  else if (d === 'wave') { c.strokeStyle = 'rgba(220,250,255,.95)'; c.lineWidth = lw * 2; c.beginPath(); c.moveTo(cx - w * 0.5, cy - h * 0.9); c.quadraticCurveTo(cx, cy - h * 1.35, cx + w * 0.35, cy - h * 1.05); c.quadraticCurveTo(cx + w * 0.15, cy - h * 1.0, cx + w * 0.2, cy - h * 0.88); c.stroke(); }
  else if (d === 'moon') { const x = cx, y = cy - h * 0.62, r = s * 0.08; c.fillStyle = 'rgba(255,246,200,.95)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, TAU); c.fill(); }
  else if (d === 'drops') { c.fillStyle = 'rgba(180,230,255,.85)'; for (const [a, b] of [[-0.55, -0.2], [0.5, -0.45], [0.2, 0.25], [-0.3, 0.45]]) { const x = cx + a * w, y = cy + b * h; c.beginPath(); c.moveTo(x, y - s * 0.06); c.quadraticCurveTo(x + s * 0.04, y, x, y + s * 0.03); c.quadraticCurveTo(x - s * 0.04, y, x, y - s * 0.06); c.fill(); } }
  else if (d === 'crystal') { for (let i = -1; i <= 1; i++) { const x = cx + i * w * 0.32, y = cy - h * (0.9 - Math.abs(i) * 0.12), hh = s * (0.2 - Math.abs(i) * 0.05); c.fillStyle = hsl(285 + i * 25, 70, 78, 0.95); c.strokeStyle = hsl(285, 40, 30); c.beginPath(); c.moveTo(x - s * 0.04, y); c.lineTo(x, y - hh); c.lineTo(x + s * 0.04, y); c.closePath(); c.fill(); c.stroke(); } }
  else if (d === 'moss') { c.fillStyle = 'rgba(90,160,70,.9)'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(cx + i * w * 0.13, cy - h * (0.88 - Math.abs(i) * 0.03), s * 0.05, 0, TAU); c.fill(); } }
  else if (d === 'petals') { for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * w * 0.2, y = cy - h * (0.95 - Math.abs(i - 2.5) * 0.05); c.fillStyle = hsl(320 + i * 14, 85, 76); c.beginPath(); c.arc(x, y, s * 0.045, 0, TAU); c.fill(); } c.fillStyle = '#ffe58a'; c.beginPath(); c.arc(cx, cy - h * 1.0, s * 0.03, 0, TAU); c.fill(); }
  else if (d === 'rainbow') { for (let i = 0; i < 5; i++) { c.strokeStyle = hsl(i * 60, 90, 66, 0.7); c.lineWidth = s * 0.035; c.beginPath(); c.arc(cx, cy - h * 0.1, w * (1.15 + i * 0.07), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else if (d === 'stars') { for (let i = 0; i < 3; i++) { const a = tt * 1.4 + i * TAU / 3; c.fillStyle = '#fff3b0'; starPath(c, cx + Math.cos(a) * w * 1.25, cy - h * 0.5 + Math.sin(a) * h * 0.35, s * 0.05, s * 0.02, 5, -Math.PI / 2); c.fill(); } }
  else if (d === 'swirl') { c.strokeStyle = 'rgba(230,255,250,.75)'; c.lineWidth = lw * 1.3; for (const sd of [-1, 1]) { c.beginPath(); c.arc(cx + sd * w * 1.15, cy - h * 0.3, s * 0.1, tt * 2 * sd, tt * 2 * sd + Math.PI * 1.4); c.stroke(); } }
  c.restore();
}
