/* ---------- the form compass (4.2.2) ----------
   Which Mythic form the Glimmerkin leans towards, how far behind each other form is and what would take it into the
   lead, the forms the family already has, and the Prismheart's three conditions. Opened by tapping the stage name in
   the top panel or from the journal. One bond level before Mythic, a sheet says once which form it will become, and
   until then each portal in Where to? says which form it pulls towards. Once Mythic, it keeps learning forms (4.2.3):
   each of the six is learnt from its berries and its world type, counted since the last form it learnt, and the
   player chooses which learnt form it wears. */
const COMPASS_MARKS_AT = 6;   // the bond level from which Where to? marks portals with their form
const COMPASS_AHEAD_AT = 9;   // the bond level of the heads-up
const COMPASS_MOST = 60;      // how many berries or worlds the compass looks ahead before it says "a long way"
const SHIFT_BERRIES = 12, SHIFT_VISITS = 3;   // since its last form: this many of a form's berries and visits to its world type
const LEARNT_ONLY = { moon: { n: 4, what: 'quests finished at night', key: 'qNight' }, storm: { n: 4, what: 'quests finished in weather', key: 'qWeather' }, hearth: { n: 5, what: 'quests finished with friends in the party', key: 'qFriends' } };   // circle one's last three (4.2.4)
const CIRCLE_DUST = 300, FORM_DUST = 40;   // the gift for finishing a circle, and for each form new to the family (4.2.5)
/* A form's own colour, for pennants, frames and the sash. */
const FORM_HUE = { prism: 0, moon: 220, storm: 228, hearth: 345 };
const formColour = (f, l) => f === 'prism' ? hsl((T * 40) % 360, 85, l || 66) : hsl(EL_HUE[f] !== undefined ? EL_HUE[f] : FORM_HUE[f], f === 'moon' ? 25 : f === 'storm' ? 35 : 82, l || (f === 'moon' ? 80 : 64));
/* A form new to the family: its gift, and when and by whom it came, for the hall. */
function formFirst(el, p) {
  if (familyForms().has(el)) return false;
  S.formAt = S.formAt || {}; S.formAt[el] = { at: Date.now(), by: p.name }; S.dust += FORM_DUST; return true;
}
const formWorld = el => BIOMES.find(b => b.el === el);
/* Counts the quests the last three forms are learnt from, as each successful quest ends. */
function formQuest(q) {
  const j = S.j; if (NIGHT_HOURS(new Date().getHours())) j.qNight = (j.qNight || 0) + 1;
  if (q.world && q.world.weather) j.qWeather = (j.qWeather || 0) + 1;
  const ids = (q.lits || []).map(f => f.l.id); if (ids.some((a, i) => ids.some((b, k) => k > i && areFriends(a, b)))) j.qFriends = (j.qFriends || 0) + 1;
}
/* Where counting starts for the next form: berries eaten and visits so far. */
const shiftMark = () => ({ at: Date.now(), ate: Object.assign({}, S.pet.ate || {}), visits: Object.assign({}, formVisits()), q: { qNight: S.j.qNight || 0, qWeather: S.j.qWeather || 0, qFriends: S.j.qFriends || 0 } });
/* At bond level 10: its first form, from the pull (4.2), and counting starts for the next. */
function becomeMythic(p) {
  const f = formNow(p), first = p === S.pet && formFirst(f, p);
  p.form = f; p.forms = [f];
  if (p === S.pet) p.since = shiftMark();
  return first;
}
/* How far the Glimmerkin is towards learning a form it does not know yet: berries and visits since its last form,
   or for the Prismheart the usual balance (4.4.8.2), counted over its whole life. */
function shiftProgress(el) {
  const p = S.pet;
  if (el === 'prism') { const pb = prismBalance(p, formVisits()); return { prism: true, ok: pb.ok, part: pb.ok ? 1 : Math.min(1, (Math.min(pb.lo, PRISM_MIN) / PRISM_MIN + (pb.hi ? Math.min(1, pb.lo / (pb.hi * PRISM_SHARE)) : 0) + pb.seen / BIOMES.length) / 3) }; }
  const since = p.since || shiftMark(), X = LEARNT_ONLY[el];
  if (X) { const n = Math.max(0, (S.j[X.key] || 0) - ((since.q || {})[X.key] || 0)); return { n, of: X.n, what: X.what, ok: n >= X.n, part: Math.min(1, n / X.n) }; }
  const w = formWorld(el).id;
  const b = Math.max(0, ((p.ate || {})[el] || 0) - (since.ate[el] || 0)), v = Math.max(0, (formVisits()[w] || 0) - (since.visits[w] || 0));
  return { b, v, ok: b >= SHIFT_BERRIES && v >= SHIFT_VISITS, part: (Math.min(b, SHIFT_BERRIES) / SHIFT_BERRIES + Math.min(v, SHIFT_VISITS) / SHIFT_VISITS) / 2 };
}
/* The forms still to learn, nearest first; the Prismheart only for a Glimmerkin that can become one. */
function shiftLeft() {
  const p = S.pet, have = new Set(formsOf(p)), fam = familyForms();
  return CIRCLE_ONE.filter(el => el !== 'prism' || prismOpen()).filter(el => !have.has(el)).map(el => ({ el, ...shiftProgress(el) }))
    .sort((a, b) => (b.ok - a.ok) || (fam.has(a.el) - fam.has(b.el)) || (b.part - a.part));
}
/* The form ready to be learnt now, if any: one the family lacks first. */
const shiftReady = () => S.pet.form ? (shiftLeft().find(f => f.ok) || null) : null;
/* Learns it, at the nest with nothing else open: the sheet offers to wear it. */
function tellShift() {
  const f = shiftReady(); if (!f || scene !== 'home' || !ui.sheet.hidden) return false;
  const p = S.pet, was = p.form, newToFamily = formFirst(f.el, p);
  p.forms.push(f.el); p.since = shiftMark(); save(); updateHud(); sfx('grow');
  const crest = checkCrest(), circle = checkCircle();
  openSheet('<h2>A new form</h2><div style="display:flex;justify-content:center"><canvas data-ic="form:' + f.el + '" data-size="120"></canvas></div><p>' + esc(p.name) + ' has learnt the <b>' + FORMS[f.el].name + '</b>, with ' + FORMS[f.el].text + '. ' + (newToFamily ? 'It is new to the family.' : 'The family has had it before.') + '</p>' + (newToFamily ? '<div class="card"><canvas data-ic="pennant:' + f.el + '" data-size="46"></canvas><div class="tx"><strong>A pennant for the nest, and ' + FORM_DUST + ' stardust</strong><small>Every form new to the family hangs a pennant in its colour on the bunting over the nest.</small></div></div>' : '') + '<p class="dim">It now knows ' + p.forms.length + ' forms. Tap its stage in the top panel to change which one it wears.</p>' +
    '<div class="btns"><button class="btn" data-do="keep">Keep the ' + FORMS[was].name + '</button><button class="btn main" data-do="wear">Wear it</button></div>',
    { keep: closeSheet, wear: () => { wearForm(f.el); closeSheet(); } }, () => { if (crest) setTimeout(tellCrest, 400); else if (circle) setTimeout(tellCircle, 400); });
  return true;
}
/* Wears a form it has learnt: the look, the top panel, and everything that reads pet.form follow. */
function wearForm(el) {
  const p = S.pet; if (!formsOf(p).includes(el) || p.form === el) return;
  p.form = el; home.look = petLook(p); layoutHome(); updateHud(); save(); sfx('grow');
  burst(home.cx, home.gy - home.petS * 0.5, 22, 48, { kind: 'star', v: 150, size: 6, life: 1 });
}
/* What the leader would be after n more berries of el (eaten as Feed does) and v more visits to its world type. */
function formAfter(el, n, v) {
  const p = S.pet, diet = Object.assign({}, p.diet || {}), ate = Object.assign({}, p.ate || {}), vis = Object.assign({}, formVisits()), w = formWorld(el).id;
  for (let i = 0; i < n; i++) { for (const k in diet) diet[k] *= 0.88; diet[el] = (diet[el] || 0) + 1; ate[el] = (ate[el] || 0) + 1; }
  vis[w] = (vis[w] || 0) + v;
  const q = { seed: p.seed, diet, ate };
  return prismOpen() && prismBalance(q, vis).ok ? 'prism' : formFor(q, vis);
}
/* The fewest berries alone, and the fewest visits alone, that would put el in the lead (null past COMPASS_MOST). */
function formCatchUp(el) {
  let n = null, v = null;
  for (let i = 1; i <= COMPASS_MOST && n === null; i++) if (formAfter(el, i, 0) === el) n = i;
  for (let i = 1; i <= COMPASS_MOST && v === null; i++) if (formAfter(el, 0, i) === el) v = i;
  return { n, v };
}
/* The six forms in order of pull, strongest first, with the leader marked. */
function formRace() {
  const sc = formScores(S.pet, formVisits()), lead = formFor(S.pet, formVisits());
  return ELS.map(el => ({ el, score: sc[el], lead: el === lead })).sort((a, b) => (b.lead - a.lead) || (b.score - a.score));
}
const nOf = (n, one) => n + ' ' + (n === 1 ? one : plural(one));
function catchUpLine(el) {
  const c = formCatchUp(el), B = formWorld(el), berry = BERRY[el];
  const a = c.n !== null ? nOf(c.n, berry) : '', b = c.v !== null ? nOf(c.v, B.name + ' world') : '';
  return a && b ? a + ', or ' + b + ', would take the lead.' : a || b ? (a || b) + ' would take the lead.' : 'A long way behind.';
}
/* The Prismheart's three conditions as a checklist, for a Glimmerkin that can become one. */
function prismChecklist() {
  const pb = prismBalance(S.pet, formVisits()), ate = S.pet.ate || {}, vis = formVisits();
  const least = ELS.slice().sort((a, b) => (ate[a] || 0) - (ate[b] || 0))[0], missing = BIOMES.filter(b => !(vis[b.id] > 0)).map(b => b.name);
  const tick = ok => '<span class="ptick' + (ok ? ' ok' : '') + '" aria-hidden="true">' + (ok ? '✓' : '○') + '</span>';
  const li = (ok, text) => '<li>' + tick(ok) + '<span>' + text + '</span></li>';
  return '<ul class="plain checks">' +
    li(pb.lo >= PRISM_MIN, 'Every kind of berry eaten at least ' + PRISM_MIN + ' times. ' + (pb.lo >= PRISM_MIN ? 'Done.' : 'The least eaten is ' + BERRY[least] + ', ' + pb.lo + ' of ' + PRISM_MIN + '.')) +
    li(pb.lo >= pb.hi * PRISM_SHARE && pb.hi > 0, 'The least-eaten kind at least three quarters as often as the most: ' + pb.lo + ' against ' + pb.hi + (pb.lo >= pb.hi * PRISM_SHARE && pb.hi > 0 ? '. Done.' : ', so ' + BERRY[least] + ' needs ' + Math.max(1, Math.ceil(pb.hi * PRISM_SHARE) - pb.lo) + ' more.')) +
    li(pb.seen >= BIOMES.length, 'Every world type visited: ' + pb.seen + ' of ' + BIOMES.length + (missing.length ? '. Still to visit: ' + missing.join(', ') + '.' : '. Done.')) + '</ul>';
}
function openCompass(back) {
  const p = S.pet, L = petLevel(p.xp), fam = familyForms(), firsts = crestFirsts(), pf = p.form, lean = formNow(p), po = prismOpen();
  const famLine = 'The family has ' + circleHad() + ' of the 10 forms in circle one.';
  const tag = t => ' <small class="ctag">· ' + t + '</small>';
  const famTag = el => fam.has(el) ? 'the family has it' + (firsts[el] ? ': ' + esc(firsts[el].name) : '') : '';
  let h = '<h2>Mythic forms · circle one</h2>';
  if (pf) {
    const learnt = formsOf(p), left = shiftLeft();
    h += '<p>' + esc(p.name) + ' is a ' + FORMS[pf].name + ', with ' + FORMS[pf].text + ', and has learnt ' + nOf(learnt.length, 'form') + '. ' + famLine + (learnt.length > 1 ? ' Tap a form it has learnt to wear it.' : '') + '</p>';
    h += '<h3>Learnt</h3><div class="grid">' + learnt.map(el => '<button class="cell' + (el === pf ? ' on' : '') + '" data-do="wear" data-el="' + el + '"' + (el === pf ? ' aria-pressed="true"' : '') + '><canvas data-ic="form:' + el + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span><em>' + (el === pf ? 'wearing' : 'wear') + '</em></button>').join('') + '</div>';
    if (left.length) h += '<h3>Learning next</h3><p class="dim">Counted since it learnt the ' + FORMS[learnt[learnt.length - 1]].name + '. One of the six is learnt with ' + SHIFT_BERRIES + ' of its berries eaten and ' + SHIFT_VISITS + ' visits to its world type; the last three of the circle are learnt on quests.</p><div class="list">' + left.map(f => {
      const t = f.ok ? 'ready' : famTag(f.el), line = f.prism ? 'Needs the Prismheart\'s three conditions, over its whole life.' : f.what ? f.n + ' of ' + f.of + ' ' + f.what + (f.el === 'storm' && !unlocked('weather') ? '. Weather comes after fourteen quests.' : '') : f.b + ' of ' + SHIFT_BERRIES + ' ' + plural(BERRY[f.el]) + ' · ' + f.v + ' of ' + SHIFT_VISITS + ' ' + formWorld(f.el).name + ' worlds';
      return '<div class="card' + (f.ok ? ' lead' : '') + '"><canvas data-ic="form:' + f.el + '" data-size="48"></canvas><div class="tx"><strong>' + FORMS[f.el].name + (t ? tag(t) : '') + '</strong><small>' + line + '</small><span class="bar"><i style="width:' + Math.round(100 * f.part) + '%"></i></span></div></div>';
    }).join('') + '</div>' + (left.some(f => f.prism) ? prismChecklist() : '');
    else h += '<p class="dim">' + esc(p.name) + ' has learnt every form there is.</p>';
  } else {
    h += '<p>' + esc(p.name) + ' is at bond level ' + L + '. At level 10 it becomes a Mythic, and right now it leans towards the <b>' + FORMS[lean].name + '</b>' + (fam.has(lean) ? ', a form the family already has.' : ', a form the family does not have yet.') + ' ' + famLine + '</p>';
    if (po) h += '<h3>The Prismheart</h3><p class="dim">Under the six-form crest, ' + esc(p.name) + ' can become the seventh form' + (lean === 'prism' ? ', and is on course to.' : ' if all three hold when it reaches level 10.') + '</p>' + prismChecklist();
    const race = formRace(), top = race[0].score;
    h += '<h3>Which form it becomes</h3><p class="dim">Each berry eaten pulls towards its form, more while it is a recent favourite, and each visit to a world type pulls towards that world\'s form.</p><div class="list">' + race.map(r => {
      const lead = r.lead && lean !== 'prism', gap = Math.round(lead ? r.score - race[1].score : top - r.score);
      const line = lead ? (gap >= 1 ? 'Ahead by ' + gap + '.' : 'Only just ahead.') : (gap >= 1 ? gap + ' behind.' : 'Level, but behind on the tie.') + (fam.has(r.el) ? '' : ' ' + catchUpLine(r.el));
      const t = lead ? 'leaning' : famTag(r.el);
      return '<div class="card' + (lead ? ' lead' : '') + '"><canvas data-ic="form:' + r.el + '" data-size="48"></canvas><div class="tx"><strong>' + FORMS[r.el].name + (t ? tag(t) : '') + '</strong><small>' + line + '</small><span class="bar"><i style="width:' + Math.round(100 * (top ? Math.max(0, r.score) / top : 0)) + '%"></i></span></div></div>';
    }).join('') + '</div>';
    h += '<h3>Learnt later</h3><p class="dim">Once it is a Mythic, ' + esc(p.name) + ' keeps learning forms' + (po ? '.' : ', and the Prismheart opens once the family has all six.') + ' The last three are learnt on quests.</p><div class="grid">' + ['prism', 'moon', 'storm', 'hearth'].map(el => '<div class="cell' + (fam.has(el) ? '' : ' unk') + '"><canvas data-ic="form:' + el + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (firsts[el] ? '<em>' + esc(firsts[el].name) + '</em>' : '') + '</div>').join('') + '</div>';
  }
  if (fam.size) h += '<h3>The family has</h3><div class="grid">' + CIRCLE_ONE.filter(el => fam.has(el)).map(el => '<div class="cell"><canvas data-ic="' + (firsts[el] ? firsts[el].ic : 'berry:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (firsts[el] ? '<em>' + esc(firsts[el].name) + '</em>' : '') + '</div>').join('') + '</div>';
  openSheet(h + '<div class="btns">' + (fam.size ? '<button class="btn" data-do="hall">The hall of forms</button>' : '') + '<button class="btn main" data-do="ok">' + (back ? back.label : 'Close') + '</button></div>', { ok: () => back ? back.go() : closeSheet(), wear: d => { wearForm(d.el); openCompass(back); }, hall: () => openHall({ label: 'Back to the compass', go: () => openCompass(back) }) });
}
/* The heads-up, once per Glimmerkin, at the nest with nothing else open, from bond level 9 until it is a Mythic. */
const aheadDue = () => !S.pet.form && !S.pet.nine && petLevel(S.pet.xp) >= COMPASS_AHEAD_AT && stageOf(petLevel(S.pet.xp)) < 3;
function tellAhead() {
  if (!aheadDue() || scene !== 'home' || !ui.sheet.hidden) return false;
  const p = S.pet, lean = formNow(p), has = familyForms().has(lean); p.nine = true; save(); sfx('chirp');
  openSheet('<h2>One level to go</h2><div style="display:flex;justify-content:center"><canvas data-ic="form:' + lean + '" data-size="110"></canvas></div><p>' + esc(p.name) + ' is at bond level ' + petLevel(p.xp) + '. At level 10 it becomes a Mythic, and right now that would be a <b>' + FORMS[lean].name + '</b>, ' + (has ? 'a form the family already has.' : 'a form the family does not have yet.') + '</p><p class="dim">The berries it eats and the worlds it visits can still change that. Tap its stage in the top panel at any time for the form compass.</p>' +
    '<div class="btns"><button class="btn" data-do="compass">The form compass</button><button class="btn main" data-do="ok">Good</button></div>', { ok: closeSheet, compass: () => openCompass() });
  return true;
}
/* The line a portal shows in Where to?: the form its world type pulls towards, until the Glimmerkin is a Mythic. */
function portalFormLine(biome) {
  const p = S.pet, B = BIOMES.find(b => b.id === biome); if (!B) return '';
  if (p.form) {   // learning: a world type whose form it has not learnt, until its visits are done
    if (formsOf(p).includes(B.el)) return ''; const f = shiftProgress(B.el); if (f.v >= SHIFT_VISITS) return '';
    return '<span class="fmark" style="color:' + hsl(EL_HUE[B.el], 85, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Learning the ' + FORMS[B.el].name + ': ' + f.v + ' of ' + SHIFT_VISITS + ' visits</span>';
  }
  if (petLevel(p.xp) < COMPASS_MARKS_AT) return '';
  const lean = formFor(p, formVisits()), fam = familyForms();
  return '<span class="fmark" style="color:' + hsl(EL_HUE[B.el], 85, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Towards the ' + FORMS[B.el].name + (B.el === lean ? ' (leaning)' : fam.has(B.el) ? ' (the family has it)' : '') + '</span>';
}
$('#stage-tag').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; sfx('chirp'); openCompass(); });
/* ---------- circle one complete (4.2.4) ---------- */
const circleHad = () => CIRCLE_ONE.filter(el => familyForms().has(el)).length;
/* Earned once, the moment the family has all ten forms of circle one. Saved in `circles`, one entry per circle. */
function checkCircle() {
  if ((S.circles || []).length || circleHad() < CIRCLE_ONE.length) return false;
  const firsts = crestFirsts(), last = Object.values(firsts).filter(f => CIRCLE_ONE.includes(f.form)).pop();
  S.circles = [{ at: Date.now(), by: last.name, form: last.form, told: false }]; S.dust += CIRCLE_DUST; giveThing('wear:sash'); save(); updateHud();
  return true;
}
function tellCircle() {
  const c = (S.circles || [])[0]; if (!c || c.told || scene !== 'home' || !ui.sheet.hidden) return false;
  c.told = true; save(); sfx('win'); const fs = crestFirsts();
  openSheet('<h2>Circle one is complete</h2><p>With ' + esc(c.by) + ' a ' + FORMS[c.form].name + ', your family has had every one of the ten forms in circle one.</p><div class="grid">' + CIRCLE_ONE.map(el => '<div class="cell"><canvas data-ic="' + (fs[el] ? fs[el].ic : 'form:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (fs[el] ? '<em>' + esc(fs[el].name) + '</em>' : '') + '</div>').join('') + '</div>' +
    '<div class="card"><canvas data-ic="crest" data-size="52"></canvas><div class="tx"><strong>A gift from the family</strong><small>' + CIRCLE_DUST + ' stardust, a gem for the crest, and the circle sash for the wardrobe: gold, with a jewel of every form.</small></div></div><div class="btns"><button class="btn main" data-do="ok">Wonderful</button></div>', { ok: closeSheet });
  return true;
}
/* ---------- the bunting and the hall of forms (4.2.5) ---------- */
/* One pennant, pointing down from (x, y): filled in the form's colour when the family has it, else a dashed outline. */
function drawPennant(c, x, y, w, f, had) {
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x, y + w * 1.15); c.closePath();
  if (had) { c.fillStyle = formColour(f); c.fill(); c.strokeStyle = 'rgba(30,16,50,.55)'; c.lineWidth = 1; c.stroke(); }
  else { c.save(); c.setLineDash([2, 3]); c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 1; c.stroke(); c.restore(); }
}
/* The bunting over the nest: a pennant for each form of circle one, with gaps for those still to find. */
function drawBunting(c, H) {
  const fam = familyForms(); if (!CIRCLE_ONE.some(f => fam.has(f))) return;
  const y0 = topIn + (roomsOpen() ? 50 : 18), x0 = 20, x1 = VW - 20, sag = 22, n = CIRCLE_ONE.length, pw = Math.min(16, (x1 - x0) / n * 0.6);
  const at = u => y0 + sag * 4 * u * (1 - u);
  c.strokeStyle = 'rgba(240,220,180,.7)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; i ? c.lineTo(x0 + (x1 - x0) * u, at(u)) : c.moveTo(x0, at(0)); } c.stroke();
  CIRCLE_ONE.forEach((f, i) => { const u = (i + 0.5) / n, sw = H.still ? 0 : Math.sin(T * 1.6 + i) * 0.6; drawPennant(c, x0 + (x1 - x0) * u + sw, at(u), pw, f, fam.has(f)); });
}
/* The hall's wall in the sleeping nook: a frame for each form, with the Glimmerkin that first brought it home. */
function drawHallWall(c, H, y, A) {
  const fs = crestFirsts(), n = CIRCLE_ONE.length, gap = 6, fw = Math.min(28, (VW - 24 - gap * (n - 1)) / n), fh = fw * 1.25, x0 = VW / 2 - (n * fw + (n - 1) * gap) / 2;
  if (!CIRCLE_ONE.some(f => fs[f])) return;
  CIRCLE_ONE.forEach((f, i) => { const x = x0 + i * (fw + gap), had = fs[f];
    c.fillStyle = had ? 'rgba(52,32,20,.95)' : 'rgba(52,32,20,.45)'; rrect(c, x, y, fw, fh, 4); c.fill(); c.strokeStyle = had ? '#d9a44a' : 'rgba(217,164,74,.45)'; c.lineWidth = 2; rrect(c, x, y, fw, fh, 4); c.stroke();
    if (had) drawCreature(c, petLook(Object.assign({}, hallMember(had), { form: f, wear: null, crown: null })), x + fw / 2, y + fh * 0.9, fw * 0.5, 0, { still: true, noShadow: true });
    else { c.fillStyle = 'rgba(255,255,255,.4)'; c.font = '800 ' + Math.round(fw * 0.5) + 'px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + fw / 2, y + fh / 2); } });
  H.hallHit = { x: x0 - 6, y: y - 6, w: n * fw + (n - 1) * gap + 12, h: fh + 12 };
}
/* The Glimmerkin a first in crestFirsts stands for. */
const hallMember = f => f.ic.startsWith('elderform:') ? S.elders[+f.ic.split(':')[1]] || S.pet : S.pet;
function hallHint(el) {
  const X = LEARNT_ONLY[el]; if (X) return 'Learnt with ' + X.n + ' ' + X.what + '.';
  if (el === 'prism') return 'Every kind of berry eaten evenly, and every world type visited, once the family has all six.';
  return BERRY[el] + 's and ' + formWorld(el).name + ' worlds.';
}
function openHall(back) {
  const fs = crestFirsts(), at = S.formAt || {}, had = CIRCLE_ONE.filter(f => fs[f]).length;
  const frame = f => { const m = fs[f], a = at[f]; return '<div class="cell hall' + (m ? '' : ' unk') + '"><canvas data-ic="' + (m ? m.ic : 'form:' + f) + '" data-size="52"></canvas><span>' + FORMS[f].name + '</span><small>' + (m ? esc(m.name) + (a ? ' · ' + shortDate(a.at) : '') : esc(hallHint(f))) + '</small></div>'; };
  openSheet('<h2>The hall of forms</h2><p class="dim">Circle one · ' + had + ' of ' + CIRCLE_ONE.length + '. Each frame holds the Glimmerkin that first brought that form home.</p><div class="grid">' + CIRCLE_ONE.map(frame).join('') + '</div>' +
    '<div class="btns"><button class="btn main" data-do="ok">' + (back ? back.label : 'Close') + '</button></div>', { ok: () => back ? back.go() : closeSheet() });
}
const shortDate = t => { const d = new Date(t); return d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'short' }) + (d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()); };
