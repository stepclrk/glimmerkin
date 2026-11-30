/* ===== The pond (section 4.4.26) =====
   Two things happen at the garden's pond. When a Tide little jumps in, once a local day it dives to the bottom and
   comes up with something that sank: berries, stardust or a seed, the same for everyone with that nest that day. And
   a frog family lives in the first pond the Glimmerkin walks beside: frog spawn for two days, tadpoles for two more,
   then a frog, with another every three days up to five. The frogs hop between the pond and the beds. Saved in
   `garden`: `dive` (the local day of the last dive) and `frogs` ({ q, from }: the quarter of its pond and the local
   day the spawn was laid). */
const POND = { SPAWN: 2, TADS: 2, EVERY: 3, MAX: 5, DIVE_T: 2.2, NEAR: 3 };
const DIVE_FINDS = [
  { k: 'berries', n: 2, w: 3 }, { k: 'dust', n: 8, w: 3 }, { k: 'seed', n: 1, w: 2 }, { k: 'dust', n: 15, w: 1 }
];
const pondTiles = M => { const out = []; for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (M.rows[y][x] === '~') out.push({ x, y }); return out; };
/* The frog family as it is today: none, spawn, tadpoles, or frogs and how many. */
function frogFamily() {
  const g = ensureGarden(), f = g.frogs; if (!f) return null; const d = localDay() - f.from;
  if (d < POND.SPAWN) return { q: f.q, st: 'spawn', n: 0, d };
  if (d < POND.SPAWN + POND.TADS) return { q: f.q, st: 'tads', n: 0, d };
  return { q: f.q, st: 'frogs', n: Math.min(POND.MAX, 1 + Math.floor((d - POND.SPAWN - POND.TADS) / POND.EVERY)), d };
}
const frogLabel = F => !F ? '' : F.st === 'spawn' ? 'Frog spawn' : F.st === 'tads' ? 'Tadpoles' : 'The frog family: ' + F.n;
/* Walking up beside a pond for the first time: the frog family begins there. */
function pondArrive(near) {
  const g = ensureGarden(); if (g.frogs || !GA || !near) return;
  g.frogs = { q: GA.q, from: localDay() }; save(); toast('There is frog spawn in the pond. Come back over the next few days to see it grow.', 4200);
}
/* What the Tide little brings up today. */
function diveFind() {
  const r = RNG((localDay() * 2654435761 ^ gardenSeed()) >>> 0), tot = DIVE_FINDS.reduce((a, d) => a + d.w, 0); let u = r.f() * tot, D = DIVE_FINDS[0];
  for (const d of DIVE_FINDS) { if (u < d.w) { D = d; break; } u -= d.w; }
  return { k: D.k, n: D.n, el: r.pick(ELS) };
}
const diveOpen = () => ensureGarden().dive !== localDay();
/* A Tide little has jumped in: if the pond has not been dived today, it dives. */
function pondDive(f) { if (!GA || !f || !diveOpen() || GA.dive) return false; GA.dive = { id: f.l.id, t: T }; return true; }
function diveUp() {
  const A = GA, d = A.dive; A.dive = null; const g = ensureGarden(), f = A.lits.find(o => o.l.id === d.id); if (!diveOpen()) return;
  const F = diveFind(); g.dive = localDay(); let what;
  if (F.k === 'berries') { S.pantry[F.el] = (S.pantry[F.el] || 0) + F.n; what = 'two ' + berryPlural(F.el); }
  else if (F.k === 'seed') { g.seeds[F.el] = (g.seeds[F.el] || 0) + 1; what = aOrAn(FLOWERS[F.el].name) + ' seed for the seed tray'; }
  else { S.dust += F.n; what = F.n + ' stardust that sank long ago'; }
  if (f) { f.hop = 1; const V = gardenView(); burst((f.x + 0.5 - V.ox) * V.ts, V.top + (f.y + 0.3 - V.oy) * V.ts, 14, 200, { kind: 'star', v: 110, size: 4 }); }
  sfx('pick'); S.j.dives = (S.j.dives || 0) + 1; save(); gardenHud();
  toast((f ? f.l.name : 'A little') + ' comes up with ' + what + '! The pond will have something new tomorrow.', 4600);
}
/* Each frame: the dive, the spawn or tadpoles in the water, the frogs hopping, and a label near the pond. */
function drawPond(c, A, X, Y, ts, dt) {
  if (A.dive && T - A.dive.t >= POND.DIVE_T) diveUp();
  const tiles = pondTiles(A.M); if (!tiles.length) return;
  const mid = tiles.reduce((a, p) => ({ x: a.x + p.x / tiles.length, y: a.y + p.y / tiles.length }), { x: 0, y: 0 }), top = Math.min(...tiles.map(p => p.y));
  if (A.dive) { villageLabel(c, X(mid.x + 0.5), Y(top) - 6, 'Diving for treasure'); }
  const near = tiles.some(p => Math.abs(A.px - p.x) + Math.abs(A.py - p.y) <= POND.NEAR); pondArrive(near);
  const F = frogFamily(); if (!F || F.q !== A.q) return;
  const p0 = tiles[0];
  if (F.st === 'spawn') { for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.08 + (i % 5) * 0.035; c.fillStyle = 'rgba(235,245,240,.85)'; c.beginPath(); c.arc(X(p0.x + 0.5 + Math.cos(a) * r), Y(p0.y + 0.5 + Math.sin(a) * r * 0.6), ts * 0.04, 0, TAU); c.fill(); c.fillStyle = '#1f2a24'; c.beginPath(); c.arc(X(p0.x + 0.5 + Math.cos(a) * r), Y(p0.y + 0.5 + Math.sin(a) * r * 0.6), ts * 0.015, 0, TAU); c.fill(); } }
  else if (F.st === 'tads') { c.strokeStyle = '#1f2a24'; c.fillStyle = '#1f2a24'; c.lineWidth = Math.max(1, ts * 0.025); for (let i = 0; i < 6; i++) { const p = tiles[i % tiles.length], u = REDUCED ? i : T * 0.6 + i * 1.7, x = X(p.x + 0.5 + Math.cos(u) * 0.25), y = Y(p.y + 0.5 + Math.sin(u * 1.3) * 0.18), dir = -Math.sin(u) >= 0 ? 1 : -1; c.beginPath(); c.ellipse(x, y, ts * 0.04, ts * 0.03, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - dir * ts * 0.03, y); c.quadraticCurveTo(x - dir * ts * 0.08, y + Math.sin(T * 12 + i) * ts * 0.03, x - dir * ts * 0.12, y); c.stroke(); } }
  else {
    const beds = A.M.soils.map((s, i) => ({ s, b: here().beds[i] })).filter(o => !A.shut.has(o.s.y * A.M.W + o.s.x)).sort((a, b) => (b.b ? 1 : 0) - (a.b ? 1 : 0)), v = visitorById('frog');
    for (let i = 0; i < F.n; i++) {
      const home = tiles[i % tiles.length], bed = beds.length ? beds[i % beds.length].s : home, cyc = REDUCED ? 0 : (T * 0.12 + i * 0.37) % 2, at = cyc < 1 ? home : bed;
      const hop = cyc % 1 > 0.9 ? Math.sin((cyc % 1 - 0.9) * 10 * Math.PI) * ts * 0.25 : 0, x = X(at.x + 0.5 + (at === home ? (i % 3 - 1) * 0.25 : 0.38)), y = Y(at.y + (at === home ? 0.7 : 0.82)) - hop;
      drawVisitor(c, v, x, y, ts * 0.42, T + i, A.night > 0.5, false);
    }
  }
  if (near) villageLabel(c, X(mid.x + 0.5), Y(mid.y + 1.6), frogLabel(F));
}
