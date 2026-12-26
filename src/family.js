/* ===== A new generation: the starlit egg, elders and the family tree ===== */
/* A Glimmerkin that is Mythic and has beaten every region lays one starlit egg. Hatching it makes the old one an
   elder, who stays at the nest with no needs, and starts a new Glimmerkin and a new journey. Everything else the nest
   owns carries on. */
const HEIR_RUB = 8;           // warmth a stroke gives the starlit egg, out of 100
const ELDER_LEARN = 3;        // praised tries to learn a trick the elder already knows
const GEN_WORDS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
const genName = n => GEN_WORDS[n - 1] ? GEN_WORDS[n - 1] + ' generation' : 'Generation ' + n;

function ensureFamily() {
  if (!S.gen) S.gen = 1; S.elders = S.elders || []; if (S.heir === undefined) S.heir = null; if (S.crest === undefined) S.crest = null;
  if (S.nestSeed === undefined) S.nestSeed = S.pet.seed;   // the garden keeps the seed it was built from
  S.reg.most = Math.max(S.reg.most || 0, S.reg.i); S.reg.stars = S.reg.stars || {};
  const p = S.pet; if (!p.born) p.born = S.createdAt || Date.now(); if (p.q0 === undefined) p.q0 = 0;
}
const elder = () => S.elders.length ? S.elders[S.elders.length - 1] : null;
/* The visits that pull towards a Mythic form: the journal's for the first Glimmerkin, as they always were, and its own
   for every one after, so a child is not pulled towards its parent's form. */
const formVisits = () => S.gen > 1 ? (S.pet.visits || {}) : S.j.biomes;
const formsOf = m => (m.forms && m.forms.length ? m.forms : m.form ? [m.form] : []);   // every form a Glimmerkin learnt (4.2.3), in order
const familyForms = () => new Set(S.elders.concat([S.pet]).flatMap(formsOf));
const sixHad = () => ELS.filter(el => familyForms().has(el)).length;   // of the six; the Prismheart is a seventh
/* The Prismheart is open once the family has all six forms, to every Glimmerkin. */
const prismOpen = () => !!S.crest;   // from the family's sixth form on (4.2.4)
/* The form the Glimmerkin becomes, or leans towards: the Prismheart when it is open and balanced, else the usual. */
const formNow = pet => pet === S.pet && prismOpen() && prismBalance(pet, formVisits()).ok ? 'prism' : formFor(pet, formVisits());
/* A later generation's worlds go deeper (DEEP in core.js): one step for the second, two from the third on. */
const worldDepth = () => clamp((S.gen || 1) - 1, 0, DEEP.length - 1);
const hasCrest = () => sixHad() >= ELS.length;
const learnAt = k => { const e = elder(); return e && e.tricks && (e.tricks[k] || 0) >= LEARN_AT ? ELDER_LEARN : LEARN_AT; };

/* Lays the starlit egg the moment the Glimmerkin is Mythic and the journey is complete, in either order. */
function checkHeir(tell) {
  if (S.heir || stageOf(petLevel(S.pet.xp)) < 3 || !journeyDone()) return false;
  S.heir = { seed: 1 + Math.floor(Math.random() * 2147483645), warm: 0, at: Date.now() }; save();
  if (tell && scene === 'home' && ui.sheet.hidden) { const due = takeUnlocks(); if (due.length) setTimeout(() => openUnlocks(due), 400); }
  return true;
}

/* ---------- at the nest ---------- */
function drawStarlitEgg(c, x, y, s, t, warm) {
  const wob = Math.sin(t * 3 + 1) * 0.04 * (1 + (warm || 0) / 50);
  glow(c, x, y, s * 0.7, 46, 100, 72, 0.45 + 0.15 * Math.sin(t * 1.6) + (warm || 0) / 300);
  c.save(); c.translate(x, y); c.rotate(wob);
  const g = c.createRadialGradient(-s * 0.08, -s * 0.12, s * 0.02, 0, 0, s * 0.38); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.55, '#ffd766'); g.addColorStop(1, '#c98a2a');
  c.fillStyle = g; c.strokeStyle = '#5a3a10'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.ellipse(0, 0, s * 0.24, s * 0.31, 0, 0, TAU); c.fill(); c.stroke();
  const sh = (t * 0.35) % 1; c.save(); c.beginPath(); c.ellipse(0, 0, s * 0.24, s * 0.31, 0, 0, TAU); c.clip();   // a slow shimmer passes over it
  const sg = c.createLinearGradient(-s * 0.5 + sh * s, -s * 0.3, -s * 0.3 + sh * s, s * 0.3); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8); c.restore();
  c.fillStyle = '#fffbe6'; for (const [a, b, q, sp] of [[-0.08, -0.12, 0.06, 1], [0.1, 0.05, 0.045, -1.3], [-0.05, 0.16, 0.035, 0.8]]) { starPath(c, a * s, b * s, q * s, q * s * 0.4, 4, t * sp); c.fill(); }
  c.restore();
}
/* Where the elder rests: once the nest has its rooms (4.3.7), in its own chair in the sleeping nook (4.3.12), so the
   middle of the nest is the Glimmerkin's. Before then, on a cloud cushion behind the nest, on the side away from the
   vase; nearer the Glimmerkin while it sleeps. */
const elderInNook = () => !!elder() && roomsOpen();
function elderSpot(H) { const p = S.pet; return p.asleep ? { x: H.cx + H.petS * 0.86, y: H.gy - H.ry * 0.35 } : { x: Math.min(H.cx + H.rx * 0.74, VW - H.petS * 0.4), y: H.gy - H.baseS * 0.62 }; }
function elderEnt(c, H, dt) {
  const e = elder(); if (!e) { H.elder = null; return null; }
  if (elderInNook()) { elderOf(H, e).nook = true; return null; }   // drawn by the nook instead
  const want = elderSpot(H), E = elderOf(H, e, want); E.nook = false; H.elderChair = null;
  E.x = lerp(E.x, want.x, Math.min(1, dt * 1.5)); E.y = lerp(E.y, want.y, Math.min(1, dt * 1.5)); E.s = H.petS * 0.75; E.purr = Math.max(0, E.purr - dt);
  return { y: E.y, draw: () => {
    const bob = Math.sin(T * 0.9) * 2, cy = E.y + bob, w = E.s * 0.62;
    glow(c, E.x, cy, w * 1.3, 250, 60, 85, 0.18);
    c.fillStyle = 'rgba(236,230,255,.9)'; for (const [dx, dy, r] of [[-0.6, 0.05, 0.36], [0.6, 0.05, 0.36], [-0.25, 0.12, 0.45], [0.28, 0.12, 0.42], [0, -0.02, 0.4]]) { c.beginPath(); c.ellipse(E.x + dx * w, cy + dy * w, r * w, r * w * 0.55, 0, 0, TAU); c.fill(); }
    drawCreature(c, E.look, E.x, cy - w * 0.06, E.s, T + 3, { mood: S.pet.asleep ? 'sleep' : E.purr > 0 ? 'happy' : 'idle', look: { x: -0.5, y: 0.1 }, noShadow: true, glow: 0.3 });
  } };
}
function elderOf(H, e, at) { return H.elder && H.elder.seed === e.seed ? H.elder : (H.elder = { seed: e.seed, look: petLook(e), x: at ? at.x : 0, y: at ? at.y : 0, s: H.petS * 0.75, purr: 0 }); }
/* The elder's chair in the sleeping nook, left of the window: it dozes there, and wakes for a tap. */
function drawElderChair(c, H, A, dt) {
  const e = elder(); if (!e || !elderInNook()) { H.elderChair = null; return; }
  const E = elderOf(H, e), s = clamp(H.baseS * 0.5, 44, 80), x = Math.max(s * 0.7, VW * 0.17), y = A.top + A.h * 0.29;
  E.x = x; E.y = y; E.s = s * 0.8; E.purr = Math.max(0, E.purr - dt); H.elderChair = { x, y: y - s * 0.3, rx: s * 0.62, ry: s * 0.6 };
  c.fillStyle = '#6e4a2c'; rrect(c, x - s * 0.62, y - s * 0.85, s * 1.24, s * 0.95, s * 0.2); c.fill();
  c.fillStyle = '#4a301b'; c.fillRect(x - s * 0.5, y + s * 0.06, s * 0.1, s * 0.3); c.fillRect(x + s * 0.4, y + s * 0.06, s * 0.1, s * 0.3);
  c.fillStyle = '#c0607a'; c.beginPath(); c.ellipse(x, y + 2, s * 0.66, s * 0.16, 0, 0, TAU); c.fill();
  drawCreature(c, E.look, x, y, E.s, T + 3, { mood: E.purr > 0 ? 'happy' : 'sleep', look: { x: 0.3, y: 0 }, noShadow: true, glow: 0.3 });
  roomText(c, e.name + ', the elder', x, y + s * 0.42, 11, 'rgba(255,230,190,.7)');
}
function elderAt(H, pt) { const E = H.elder; return E && !E.nook && Math.abs(pt.x - E.x) < E.s * 0.45 && pt.y > E.y - E.s * 1.05 && pt.y < E.y + E.s * 0.15; }
function strokeElder() {
  const H = home, E = H.elder; if (!E) return; E.purr = 1; H.strokes++;
  parts.push({ x: H.ptr ? H.ptr.x : E.x, y: (H.ptr ? H.ptr.y : E.y - E.s) - 14, vx: rnd(-20, 20), vy: -60, g: 0, life: 0, max: 0.9, kind: 'heart', h: 340, size: 6 });
  if (H.strokes % 4 === 0) sfx('purr');
}
function elderTap() { const e = elder(); if (!e) return; const i = S.elders.length; sfx('chirp'); if (home.elder) home.elder.purr = 1; toast(e.name + ', a ' + (e.form ? FORMS[e.form].name : 'Mythic') + ' elder of the ' + genName(i).toLowerCase() + '.', 3200); }
const heirSpot = H => ({ x: H.cx + H.rx * 0.36, y: H.gy + H.ry * 0.98 });
function heirEnt(c, H) {
  if (!S.heir) { H.heirPos = null; return null; }
  const P = H.heirPos = heirSpot(H), s = H.baseS * 0.46;
  return { y: P.y, draw: () => { c.fillStyle = 'rgba(8,4,20,.3)'; c.beginPath(); c.ellipse(P.x, P.y + 2, s * 0.22, s * 0.06, 0, 0, TAU); c.fill(); drawStarlitEgg(c, P.x, P.y - s * 0.28, s, T, S.heir.warm); } };
}
function strokeHeir() {
  const h = S.heir, P = home.heirPos; if (!h) return; h.warm = Math.min(100, (h.warm || 0) + HEIR_RUB);
  if (P) burst(P.x, P.y - home.baseS * 0.15, 3, 46, { v: 50, size: 3 }); if (home.strokes++ % 3 === 0) sfx('pick');
  if (h.warm >= 100 && ui.sheet.hidden) { home.ptr = null; askHatch(); }
}
function askHatch() {
  const p = S.pet;
  openSheet('<h2>The starlit egg is warm</h2><div class="card"><canvas data-ic="heir" data-size="64"></canvas><div class="tx"><strong>Hatch it?</strong><small>' + esc(p.name) + ' will become an elder. It stays at the nest, and everything you have stays too. Your new Glimmerkin starts as a Hatchling, and the journey starts again at Mossroot.</small></div></div><p class="dim">This cannot be undone.</p><div class="btns"><button class="btn" data-do="no">Not yet</button><button class="btn main" data-do="yes">Hatch</button></div>', { no: closeSheet, yes: () => { closeSheet(); hatchHeir(); } });
}
function hatchHeir() {
  const h = S.heir; if (!h) return; const old = S.pet, r = RNG(h.seed), was = petLook(old);
  if (!old.form) becomeMythic(old);
  S.elders.push({ name: old.name, seed: old.seed, xp: Math.round(old.xp), diet: Object.assign({}, old.diet), marks: (old.marks || []).slice(), form: old.form, forms: formsOf(old).slice(), tricks: Object.fromEntries(Object.keys(PET_TRICKS).filter(knows).map(k => [k, LEARN_AT])), born: old.born || S.createdAt || Date.now(), done: Date.now(), quests: S.quests - (old.q0 || 0) });
  if (old.hue0 !== undefined) S.elders[S.elders.length - 1].hue0 = old.hue0;
  if (old.wear) S.elders[S.elders.length - 1].wear = old.wear;   // the elder keeps what it was wearing; the new one hatches with nothing on
  const mark = (old.marks || []).length ? old.marks[old.marks.length - 1] : null;
  S.pet = { name: makeName(r), seed: r.int(1, 2147483646), xp: 0, belly: 62, joy: 55, rest: 100, asleep: false, diet: {}, ate: {}, marks: mark ? [mark] : [], tricks: {}, born: Date.now(), q0: S.quests, visits: {}, hue0: (was.hue + (r.f() * 40 - 20) + 360) % 360 };
  S.gen++; S.heir = null; S.reg.i = 0; S.reg.n = 0; S.reg.order = journeyOrder(S.pet.seed); S.wish = null; S.spot = null;
  home.elder = null; home.pa.trick = null; home.praise = null;
  ensureWish(); rollPortals(true); rebuildHome(); sfx('grow'); save(); updateHud();
  burst(home.cx, home.gy - home.petS * 0.5, 50, 46, { kind: 'star', v: 200, size: 7, life: 1.2 });
  const p = S.pet;
  openSheet('<h2>A new Glimmerkin</h2><div class="card"><canvas data-ic="kin" data-size="84"></canvas><div class="tx"><strong>' + esc(p.name) + '</strong><small>' + esc(genName(S.gen)) + ', child of ' + esc(old.name) + '</small></div></div><p>' + esc(old.name) + ' is an elder now, resting by the nest. ' + esc(p.name) + ' has its colouring' + (mark ? ' and its ' + MARKS[mark] : '') + '.</p><p class="dim">The journey starts again at Mossroot, and its worlds go deeper: more in the way of the portal, more glooms and tougher bosses. What ' + esc(p.name) + ' eats and where it travels will decide its own Mythic form.' + (S.crest ? ' Born under the six-form crest, it can become the seventh form, a Prismheart, if it eats every kind of berry evenly and visits every world type.' : sixHad() ? ' The family has ' + sixHad() + ' of the six so far.' : '') + '</p><div class="btns"><button class="btn main" data-do="ok">Welcome, ' + esc(p.name) + '</button></div>', { ok: closeSheet });
}
/* ---------- the six-form crest ---------- */
/* When the family has had every Mythic form, the crest hangs over the nest. The moment it comes there is a sheet that
   names who brought each form home, with a gift: stardust and the six-form circlet for the wardrobe. S.crest keeps
   when, who finished the set, and whether the sheet has been shown. */
const CREST_DUST = 300;
/* The family oldest first, the Glimmerkin last, with the one that first brought each form home. */
function crestFirsts() {
  const fam = S.elders.map((e, i) => ({ name: e.name, forms: formsOf(e), ic: 'elder:' + i })).concat([{ name: S.pet.name, forms: formsOf(S.pet), ic: 'kin' }]), out = {};
  for (const f of fam) for (const form of f.forms) if (!out[form]) out[form] = { name: f.name, form, ic: f.ic === 'kin' ? 'form:' + form : 'elderform:' + f.ic.split(':')[1] + ':' + form };   // drawn in the form it brought
  return out;
}
/* Earned once, the moment the sixth form arrives, or at load for a family that already had all six. */
function checkCrest() {
  if (S.crest || !hasCrest()) return false;
  const firsts = crestFirsts(), last = Object.values(firsts).pop();
  S.crest = { at: Date.now(), by: last.name, form: last.form, told: false };
  S.dust += CREST_DUST; giveThing('wear:circlet'); save(); updateHud();
  return true;
}
/* Shows the moment once, at the nest with nothing else open. */
function tellCrest() {
  if (!S.crest || S.crest.told || scene !== 'home' || !ui.sheet.hidden) return false;
  S.crest.told = true; save(); sfx('win'); openCrest(true);
  if (home.crestAt) for (let i = 0; i < 3; i++) burst(home.crestAt.x, home.crestAt.y, 12, i * 120 + 40, { kind: 'star', v: 140, size: 6, life: 1.2 });
  return true;
}
function openCrest(first) {
  const fs = crestFirsts(), cr = S.crest || {};
  const grid = '<div class="grid">' + ELS.map(el => { const f = fs[el]; return '<div class="cell"><canvas data-ic="' + (f ? f.ic : 'berry:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (f ? '<em>' + esc(f.name) + '</em>' : '') + '</div>'; }).join('') + '</div>';
  openSheet(first
    ? '<h2>The whole family</h2><p>With ' + esc(cr.by) + ' a ' + FORMS[cr.form].name + ', your family has had every one of the six Mythic forms. The six-form crest now hangs over the nest.</p>' + grid +
      '<div class="card"><canvas data-ic="thing:wear:circlet" data-size="52"></canvas><div class="tx"><strong>A gift from the elders</strong><small>' + CREST_DUST + ' stardust, and the six-form circlet for the wardrobe: a gold band with a light of every form.</small></div></div>' +
      '<p class="dim">Tap the crest at any time to see who brought each form home, or visit the hall of forms in the sleeping nook. From now on every Glimmerkin can reach a seventh form, the Prismheart, by eating every kind of berry evenly and visiting every world type.</p><div class="btns"><button class="btn main" data-do="ok">Wonderful</button></div>'
    : '<h2>The six-form crest</h2><p class="dim">Each form, and the Glimmerkin who first brought it home.' + (cr.at ? ' The family finished the set on ' + longDate(cr.at) + ', when ' + esc(cr.by) + ' became a ' + FORMS[cr.form].name + '.' : '') + '</p>' + grid +
      '<div class="btns"><button class="btn" data-do="hall">The hall of forms</button><button class="btn main" data-do="ok">Close</button></div>', { ok: closeSheet, hall: () => openHall({ label: 'Back to the crest', go: () => openCrest(false) }) });
}
/* The six-form crest hangs above the nest once the family has had every Mythic form. Tap it to open its sheet. */
/* The crest as a small ring, for the top panel. */
function drawCrestRing(c, x, y, r) {
  c.strokeStyle = 'rgba(255,215,102,.9)'; c.lineWidth = Math.max(1.2, r * 0.18); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  ELS.forEach((el, i) => { const a = -Math.PI / 2 + i * TAU / 6, gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r; c.fillStyle = hsl(EL_HUE[el], 90, 70); c.beginPath(); c.arc(gx, gy, r * 0.32, 0, TAU); c.fill(); });
  if ((S.circles || []).length) { glow(c, x, y, r * 0.9, 50, 100, 80, 0.5); c.fillStyle = '#fff6d0'; c.beginPath(); c.moveTo(x, y - r * 0.45); c.lineTo(x + r * 0.32, y); c.lineTo(x, y + r * 0.45); c.lineTo(x - r * 0.32, y); c.closePath(); c.fill(); }   // a gem for each completed circle (4.2.5)
}
/* A star on a nest piece for each later generation that beat its region's heart again. */
function drawPieceStars(c, cx, ny, nrx, nry, bs) {
  const st = S.reg.stars || {};
  BIOMES.forEach((b, i) => { const n = Math.min(5, st[b.id] || 0); if (!n || !S.reg.built.includes(b.id)) return; const a = 0.3 + i * (Math.PI - 0.6) / 5, x = cx + Math.cos(a) * nrx, y = ny + Math.sin(a) * nry + bs * 0.07; c.fillStyle = '#ffd766'; for (let k = 0; k < n; k++) { starPath(c, x + (k - (n - 1) / 2) * bs * 0.05, y, bs * 0.022, bs * 0.009, 5, -Math.PI / 2); c.fill(); } });
}

/* ---------- the journal ---------- */
const longDate = t => { const d = new Date(t); return d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'long' }) + ' ' + d.getFullYear(); };
function familyJournal() {
  if (S.gen < 2 && !S.heir) return '';
  const forms = familyForms(), row = (ic, name, line, small) => '<div class="card"><canvas data-ic="' + ic + '" data-size="52"></canvas><div class="tx"><strong>' + esc(name) + '</strong><small>' + esc(line) + '</small><small>' + esc(small) + '</small></div></div>';
  const p = S.pet, L = petLevel(p.xp), now = (stageOf(L) >= 3 && p.form ? FORMS[p.form].name : STAGES[stageOf(L)]) + ', bond level ' + L;
  return '<h3>The family · ' + S.gen + (S.gen === 1 ? ' generation' : ' generations') + '</h3><p class="dim">' + (S.heir ? 'A starlit egg waits in the nest. Rub it warm to hatch a new Glimmerkin. ' : '') + (worldDepth() ? 'Worlds go deeper for this generation: up to ' + DEEP[worldDepth()].gates + ' blockers on the way and bosses with up to ' + DEEP[worldDepth()].hearts + ' hearts. ' : '') + 'Forms in the family: ' + sixHad() + ' of 6' + (forms.size ? ' (' + [...forms].map(f => FORMS[f].name).join(', ') + ')' : '') + '.' + (hasCrest() ? ' The six-form crest hangs over the nest' + (S.crest ? ', since ' + longDate(S.crest.at) : '') + '. Tap it to see who brought each form home.' : '') + '</p><div class="list">' +
    S.elders.map((e, i) => row('elder:' + i, e.name, genName(i + 1) + ' · ' + (e.form ? FORMS[e.form].name : 'Mythic'), 'Hatched ' + longDate(e.born) + ', an elder since ' + longDate(e.done) + ', ' + e.quests + (e.quests === 1 ? ' quest' : ' quests'))).join('') +
    row('kin', p.name, genName(S.gen) + ' · ' + now, 'Hatched ' + longDate(p.born || S.createdAt) + ', ' + (S.quests - (p.q0 || 0)) + (S.quests - (p.q0 || 0) === 1 ? ' quest' : ' quests') + ' so far') + '</div>';
}
