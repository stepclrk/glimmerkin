/* ===== The Saturday fair (section 4.4.24) =====
   On Saturdays, and through Sunday, bunting goes up in Glimmer village and a fair tent stands at the back. Each weekend
   has one contest, in turn (FAIR_CONTESTS): the best-dressed Glimmerkin, then a little-games contest, then the flower show
   (section 4.4.25). One entry a weekend; three villagers enter too, with entries rolled from the weekend alone, and every entry gets a rosette:
   red for first, blue for second, yellow for third and green for taking part, with stardust to match.
   Saved as `fair`: `key` (the weekend's Saturday, as a local day), `place` (1 to 4, once entered) and `ros` (rosettes
   won, by place). */
const FAIR_CONTESTS = ['dressed', 'games', 'flowers'];
const FAIR = {
  dressed: { name: 'The best-dressed Glimmerkin', text: 'Dress your Glimmerkin in the wardrobe and enter it as it is. Each thing worn counts, more for one in its season, and more again for something on the head, at the neck and on the face.' },
  games: { name: 'The little-games contest', text: 'Choose a little to play its own game for the fair. The closer it comes to the goal, or past it, the better.' },
  flowers: { name: 'The flower show', text: 'Choose three of your blooms from the garden for the theme. They stay where they grow.' }
};
/* The flower show's theme, one a show in turn: what a bloom must be to fit it. */
const SHOW_THEMES = {
  warm: { name: 'something warm', fits: (id, b) => FLOWERS[id].hue < 70 || FLOWERS[id].hue > 300 },
  cool: { name: 'something cool', fits: (id, b) => FLOWERS[id].hue >= 70 && FLOWERS[id].hue <= 300 },
  cross: { name: 'a cross of two kinds', fits: (id, b) => FLOWERS[id].a !== FLOWERS[id].b },
  glimmer: { name: 'all that glimmers', fits: (id, b) => !!b.gl },
  lily: { name: 'lilies by lantern light', fits: (id, b) => isLily(id) }
};
const SHOW_IDS = Object.keys(SHOW_THEMES);
const showTheme = () => SHOW_IDS[((Math.floor(fairKey() / 7 / FAIR_CONTESTS.length) % SHOW_IDS.length) + SHOW_IDS.length) % SHOW_IDS.length];
/* Every bloom in the garden, in every quarter, by 'quarter:bed'. */
const showBlooms = () => quarterStores().flatMap(({ q, Z }) => Object.keys(Z.beds).filter(i => Z.beds[i].st >= 3).map(i => ({ k: q + ':' + i, b: Z.beds[i] })));
/* Three blooms against the theme, from 0 to 1: each 1 if it fits and 0.3 if not, a quarter more if it glimmers, and a
   quarter more for three different flowers. */
function showScore(list) {
  const T = SHOW_THEMES[showTheme()]; let n = 0;
  for (const b of list.slice(0, 3)) n += (T.fits(b.el, b) ? 1 : 0.3) + (b.gl ? 0.25 : 0);
  if (list.length >= 3 && new Set(list.slice(0, 3).map(b => b.el)).size === 3) n += 0.25;
  return Math.min(1, n / 4);
}
let SHOW_SEL = [];
const ROSETTE = { 1: { name: 'Red rosette', place: 'first', col: '#e8434f', dust: 30 }, 2: { name: 'Blue rosette', place: 'second', col: '#3f7fe0', dust: 20 }, 3: { name: 'Yellow rosette', place: 'third', col: '#f2c230', dust: 15 }, 4: { name: 'Green rosette', place: 'taking part', col: '#3fb56a', dust: 10 } };
const FAIR_RIVALS = 3;
function fairDow() { return new Date().getDay(); }
const fairOn = () => villageOpen() && (fairDow() === 6 || fairDow() === 0);
function fairKey() { return localDay() - (fairDow() + 1) % 7; }   // this weekend's Saturday: a Sunday counts back one day
const fairContest = () => FAIR_CONTESTS[((Math.floor(fairKey() / 7) % FAIR_CONTESTS.length) + FAIR_CONTESTS.length) % FAIR_CONTESTS.length];
function ensureFair() { const f = S.fair = S.fair && typeof S.fair === 'object' ? S.fair : { key: 0, place: 0, ros: {} }; f.ros = f.ros || {}; if (f.key !== fairKey()) { f.key = fairKey(); f.place = 0; } return f; }
/* The villagers' entries this weekend: a name and a score from 0 to 1 each, the same all weekend. */
function fairRivals() {
  const r = RNG((fairKey() * 7919 + FAIR_CONTESTS.indexOf(fairContest()) * 131) >>> 0), names = S.elders.map(e => e.name);
  const out = []; for (let i = 0; i < FAIR_RIVALS; i++) out.push({ name: names[i] || makeName(r), score: 0.25 + r.f() * 0.6 });
  if (fairContest() === 'dressed') nbFairEntrants().forEach((n, i) => { out[FAIR_RIVALS - 1 - i] = n; });   // neighbours (4.4.29) take made-up villagers' places first
  return out;
}
/* How the Glimmerkin is dressed, from 0 to 1: each thing worn 1, 2 for one in its season, 1 more for head, neck and face. */
function dressScore(cr) {
  const on = (cr || S.pet).wear || {}, sn = seasonNow(); let n = 0;
  for (const k in on) if (WEAR[on[k]]) n += WEAR[on[k]].season === sn ? 2 : 1;
  if (on.head && on.neck && on.face) n++; return Math.min(1, n / 5);
}
/* Enters a score from 0 to 1: the place it comes, its rosette and stardust. Returns the place. */
function fairEnter(score) {
  const f = ensureFair(); if (f.place) return f.place;
  const place = 1 + fairRivals().filter(r => r.score > score).length, R = ROSETTE[place];
  f.place = place; f.ros[place] = (f.ros[place] || 0) + 1; S.dust += R.dust; S.j.fairs = (S.j.fairs || 0) + 1; save(); return place;
}
const fairWon = place => 'A ' + ROSETTE[place].name.toLowerCase() + ', for ' + ROSETTE[place].place + ', and ' + ROSETTE[place].dust + ' stardust.';
function rosetteRow() { const f = S.fair, n = f ? [1, 2, 3, 4].filter(k => f.ros[k]) : []; return n.length ? '<div class="loot">' + n.map(k => '<span><canvas data-ic="rosette:' + k + '" data-size="26"></canvas>' + f.ros[k] + '</span>').join('') + '</div>' : ''; }
function openFair() {
  if (!fairOn()) { toast('The fair is on Saturdays and Sundays. Come back then.'); return; }
  const f = ensureFair(), id = fairContest(), C = FAIR[id], riv = fairRivals(), next = FAIR[FAIR_CONTESTS[(FAIR_CONTESTS.indexOf(id) + 1) % FAIR_CONTESTS.length]].name.toLowerCase();
  const head = '<h2>The Saturday fair</h2><p class="dim">This weekend: ' + esc(C.name.toLowerCase()) + '. ' + esc(C.text) + ' Every entry gets a rosette.</p>';
  const nbs = riv.filter(r => r.nb), vil = riv.filter(r => !r.nb);
  const field = nbs.length ? '<h3>Also entered</h3><div class="list">' + nbs.map(r => '<div class="card"><canvas data-ic="nbpet:n' + r.i + '" data-size="48"></canvas><span class="tx"><strong>' + esc(r.name) + '</strong><small>' + esc(r.nb) + '\'s Glimmerkin, as it is dressed today</small></span><span class="tag">Neighbour</span></div>').join('') + '</div>' + (vil.length ? '<p class="dim">And from the village: ' + vil.map(r => esc(r.name)).join(', ') + '.</p>' : '')
    : '<p class="dim">Also entered: ' + riv.map(r => esc(r.name)).join(', ') + '.</p>';
  if (f.place) { openSheet(head + '<div class="card"><canvas data-ic="rosette:' + f.place + '" data-size="56"></canvas><div class="tx"><strong>You came ' + ROSETTE[f.place].place + '</strong><small>' + esc(fairWon(f.place)) + ' Next weekend: ' + esc(next) + '.</small></div></div>' + rosetteRow() + '<div class="btns"><button class="btn main" data-do="ok">Close</button></div>', { ok: closeSheet }); return; }
  if (id === 'dressed') {
    openSheet(head + '<div style="display:flex;justify-content:center"><canvas data-ic="kin" data-size="110"></canvas></div>' + field + rosetteRow() + '<div class="btns"><button class="btn" data-do="wear">Wardrobe first</button><button class="btn main" data-do="go">Enter ' + esc(S.pet.name) + '</button></div>', {
      wear: () => openWardrobe('pet'),
      go: () => { const sc = dressScore(S.pet), p = fairEnter(sc); nbFairTell(riv, sc); sfx('win'); openFairResult(p, S.pet.name + ' parades past the judges.'); }
    });
    return;
  }
  if (id === 'flowers') { openShow(); return; }
  const ls = S.littles.filter(l => gameOf(l));
  openSheet(head + field + (ls.length ? '<div class="list">' + ls.map(l => '<button class="card" data-do="play" data-id="' + l.id + '"><canvas data-ic="little:' + l.id + '" data-size="52"></canvas><span class="tx"><strong>' + esc(l.name) + '</strong><small>' + esc(GAMES[gameOf(l)].name) + '</small></span><span class="tag">Play</span></button>').join('') + '</div>' : '<p>No little has a game of its own yet.</p>') + rosetteRow() + '<div class="btns"><button class="btn main" data-do="ok">Not now</button></div>', {
    ok: closeSheet,
    play: d => { const l = petById(+d.id) || petById(d.id); if (!l || !gameOf(l)) return; closeSheet(); leaveVillage(); startGame(gameOf(l), l, false); if (BW) BW.fair = fairKey(); }
  });
}
function openShow() {
  const all = showBlooms(), by = k => all.find(o => o.k === k); SHOW_SEL = SHOW_SEL.filter(by);
  const ic = o => '<canvas data-ic="flower:' + o.b.el + (o.b.gl ? ':g' : '') + '" data-size="44"></canvas>';
  const slots = [0, 1, 2].map(i => SHOW_SEL[i] ? '<button class="showslot on" data-do="pick" data-k="' + SHOW_SEL[i] + '">' + ic(by(SHOW_SEL[i])) + '</button>' : '<span class="showslot"></span>').join('');
  openSheet('<h2>The flower show</h2><p>This weekend\'s theme: <b>' + esc(SHOW_THEMES[showTheme()].name) + '</b>. Choose three of your blooms. They stay where they grow. Every entry gets a rosette.</p><div class="showslots">' + slots + '</div>' +
    (all.length ? '<h3>Your blooms</h3><div class="showgrid">' + all.map(o => '<button class="showslot' + (SHOW_SEL.includes(o.k) ? ' picked' : '') + '" data-do="pick" data-k="' + o.k + '" title="' + esc(FLOWERS[o.b.el].name) + '">' + ic(o) + '</button>').join('') + '</div>' : '<p class="dim">Nothing is in bloom in the garden yet. Grow a flower to enter it.</p>') +
    '<p class="dim">Also entered: ' + fairRivals().map(r => esc(r.name)).join(', ') + '.</p>' + rosetteRow() + '<div class="btns"><button class="btn" data-do="no">Not this week</button><button' + btnAttrs('main', SHOW_SEL.length ? '' : all.length ? 'Choose a bloom to enter first. Tap one under Your blooms.' : 'Nothing is in bloom yet. Grow a flower in the garden to enter it.') + ' data-do="go">Enter ' + (SHOW_SEL.length === 1 ? 'this' : 'these') + '</button></div>', {
    no: closeSheet,
    pick: d => { const i = SHOW_SEL.indexOf(d.k); if (i >= 0) SHOW_SEL.splice(i, 1); else if (SHOW_SEL.length < 3) SHOW_SEL.push(d.k); else { toast('Three blooms at most. Tap one chosen to take it out.'); return; } sfx('pick'); openShow(); },
    go: () => { const list = SHOW_SEL.map(by).filter(Boolean).map(o => o.b); if (!list.length) return; const p = fairEnter(showScore(list)); SHOW_SEL = []; S.j.shown = (S.j.shown || 0) + 1; sfx('win'); openFairResult(p, 'The judges look closely at every petal.'); }
  });
}
function openFairResult(place, line) {
  openSheet('<h2>' + (place === 1 ? 'First prize!' : place < 4 ? 'A prize!' : 'Well done!') + '</h2><div class="card"><canvas data-ic="rosette:' + place + '" data-size="64"></canvas><div class="tx"><strong>' + esc(ROSETTE[place].name) + '</strong><small>' + esc(line + ' ' + fairWon(place)) + '</small></div></div>' + rosetteRow() + '<div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet });
  updateHud();
}
/* After a little's game played for the fair: its entry, from how near it came to the goal. Returns a line, or ''. */
function fairGameEnd(b, res) {
  if (!b.fair || b.fair !== fairKey() || !fairOn() || ensureFair().place) return '';
  const p = fairEnter(Math.min(1, res.score / Math.max(1, res.goal) / 1.25));
  return 'For the fair: a' + fairWon(p).slice(1);
}
/* The fair in the village: bunting along the hill and a striped tent at the back, between the builds. */
function drawRosette(c, x, y, r, col) {
  c.save(); c.fillStyle = col; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x + sx * r * 0.15, y); c.lineTo(x + sx * r * 0.55, y + r * 1.5); c.lineTo(x + sx * r * 0.3, y + r * 1.3); c.lineTo(x + sx * r * 0.05, y + r * 1.55); c.closePath(); c.fill(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.32, 0, TAU); c.fill(); }
  c.fillStyle = '#fff6e2'; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 0.3, 0, TAU); c.fill(); c.restore();
}
function drawFair(c, G, ents, s) {
  if (!fairOn()) return;
  const y0 = G.y0 - 34; c.save(); c.strokeStyle = 'rgba(255,240,220,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(VW / 2, y0 + 26, VW, y0); c.stroke();
  for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14, x = u * VW, y = y0 + 2 * u * (1 - u) * 26; c.fillStyle = hsl((i * 47) % 360, 75, 62); c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.lineTo(x, y + 15); c.closePath(); c.fill(); }
  c.restore();
  const tx = G.x0 + G.w * 0.5, ty = G.y0 + G.h * 0.17, w = s * 0.62; VL.spots.push({ kind: 'fair', x: tx, y: ty - w * 0.4, r: w * 0.55 });
  ents.push({ y: ty - 30, draw: () => {
    c.save(); c.fillStyle = '#7a4a3a'; c.fillRect(tx - w * 0.5, ty - w * 0.42, w, w * 0.42);
    for (let j = 0; j < 5; j++) { c.fillStyle = j % 2 ? '#fff4e0' : '#e8434f'; c.beginPath(); c.moveTo(tx, ty - w * 0.95); c.lineTo(tx - w * 0.6 + j * w * 0.24, ty - w * 0.4); c.lineTo(tx - w * 0.36 + j * w * 0.24, ty - w * 0.4); c.closePath(); c.fill(); }
    c.fillStyle = '#ffd97f'; c.beginPath(); c.moveTo(tx, ty - w * 0.95); c.lineTo(tx, ty - w * 1.2); c.lineTo(tx + w * 0.2, ty - w * 1.1); c.lineTo(tx, ty - w * 1.02); c.fill();
    drawRosette(c, tx, ty - w * 0.22, w * 0.11, ROSETTE[ensureFair().place || 1].col); c.restore();
    villageLabel(c, tx, ty + 10, 'Saturday fair');
  } });
}
