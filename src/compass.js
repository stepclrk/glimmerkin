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
const formColour = (f, l) => FORMS[f] && FORMS[f].look ? hsl(FORMS[f].look.h1, 72, l || 66) : f === 'prism' ? hsl((T * 40) % 360, 85, l || 66) : hsl(EL_HUE[f] !== undefined ? EL_HUE[f] : FORM_HUE[f], f === 'moon' ? 25 : f === 'storm' ? 35 : 82, l || (f === 'moon' ? 80 : 64));
/* A form new to the family: its gift, and when and by whom it came, for the hall. */
/* ---------- circles after the first (4.2.6) ---------- */
const NUMS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const circleWord = n => 'circle ' + (NUMS[n - 1] || n);
let genMade = { seed: null, list: [] };
/* The circles open to this nest: circle one, then one more for each circle finished. Later circles are built from the
   nest's seed and their forms put in FORMS, so every name and drawing that reads FORMS knows them. */
function circlesOpen() {
  const upto = (S.circles || []).length + 1, seed = (S.nestSeed !== undefined ? S.nestSeed : S.pet.seed) >>> 0;
  if (genMade.seed !== seed || genMade.list.length < upto - 1) {
    genMade = { seed, list: genCircles(seed, upto) };
    for (const c of genMade.list) for (const f of c.forms) FORMS[f.id] = { name: f.name, text: f.text, look: f.look, how: f.how, circle: c.n };
  }
  return [{ n: 1, name: '', forms: CIRCLE_ONE }].concat(genMade.list.slice(0, upto - 1).map(c => ({ n: c.n, name: c.name, forms: c.forms.map(f => f.id) })));
}
/* The circle the family is working on now: the newest one open. */
const circleNow = () => { const cs = circlesOpen(); return cs[cs.length - 1]; };
const circleTitle = c => c.n === 1 ? 'circle one' : circleWord(c.n) + ', the ' + c.name + ' circle';
/* What each lever of a later form counts, as a running total; since a form, the difference is what counts. */
const LEVER_KEY = { night: 'qNight', weather: 'qWeather', friends: 'qFriends', trials: 'qTrials', games: 'qGames' };
function leverNow(key) {
  if (key === 'qTrials') return ((S.j.trials || {}).won) || 0;
  if (key === 'qGames') return Object.values(S.j.games || {}).reduce((a, g) => a + (g.n || 0), 0);
  return S.j[key] || 0;
}
/* "3 of 8 Emberberries", or without a count so far, "8 Emberberries". */
function needLine(h) {
  const n = (h.got !== undefined ? h.got + ' of ' : '') + h.n + ' ';
  if (h.k === 'berries') return n + plural(BERRY[h.el]);
  if (h.k === 'visits') return n + formWorld(h.el).name + ' worlds';
  return n + GEN_LEVERS[h.k].what;
}
function formFirst(el, p) {
  if (familyForms().has(el)) return false;
  S.formAt = S.formAt || {}; S.formAt[el] = { at: Date.now(), by: p.name }; S.dust += FORM_DUST; return true;
}
const formWorld = el => BIOMES.find(b => b.el === el);
/* Counts the quests the last three forms are learnt from, as each successful quest ends. */
function formQuest(q) {
  const j = S.j; if (NIGHT_HOURS(new Date().getHours())) j.qNight = (j.qNight || 0) + 1;
  if (q.world && q.world.weather) j.qWeather = (j.qWeather || 0) + 1;
  if (questFriends(q)) j.qFriends = (j.qFriends || 0) + 1;
}
const questFriends = q => { const ids = (q.lits || []).map(f => f.l.id); return ids.some((a, i) => ids.some((b, k) => k > i && areFriends(a, b))); };
/* ---------- form perks (4.2.7): a small gift for each successful quest, from the form being worn ---------- */
const PERK_BERRIES = 2, PERK_DUST = 6, PERK_ANY = 3;
/* What the form gives: berries after a quest in one world type, or stardust for a kind of quest. A later circle's
   form gives what goes with the first thing it is learnt with. */
function perkOf(f) {
  if (ELS.includes(f)) return { el: f };
  if (f === 'prism') return { any: true };
  if (f === 'moon') return { when: 'night' }; if (f === 'storm') return { when: 'weather' }; if (f === 'hearth') return { when: 'friends' };
  const h = FORMS[f] && FORMS[f].how && FORMS[f].how[0]; if (!h) return null;
  return h.el ? { el: h.el } : LEVER_KEY[h.k] && ['night', 'weather', 'friends'].includes(h.k) ? { when: h.k } : { dust: true };
}
const PERK_WHEN = { night: 'quest finished at night', weather: 'quest finished in weather', friends: 'quest finished with friends in the party' };
function perkText(f) {
  const k = perkOf(f); if (!k) return '';
  if (k.el) return PERK_BERRIES + ' more ' + plural(BERRY[k.el]) + ' after every ' + formWorld(k.el).name + ' world.';
  if (k.any) return 'One more berry of the world\'s kind after every quest.';
  if (k.when) return PERK_DUST + ' more stardust for every ' + PERK_WHEN[k.when] + '.';
  return PERK_ANY + ' more stardust for every quest finished.';
}
/* At the end of a successful quest: what the worn form adds, and the line that says so. */
function formPerk(q) {
  const f = S.pet.form, k = f && perkOf(f); if (!k) return null;
  const who = FORMS[f].name + '\'s gift: ';
  if (k.el && q.B.el === k.el) return { el: k.el, n: PERK_BERRIES, dust: 0, line: who + PERK_BERRIES + ' more ' + plural(BERRY[k.el]) + ' from the ' + formWorld(k.el).name + ' world.' };
  if (k.any) return { el: q.B.el, n: 1, dust: 0, line: who + 'one more ' + BERRY[q.B.el] + '.' };
  const on = k.when === 'night' ? NIGHT_HOURS(new Date().getHours()) : k.when === 'weather' ? !!(q.world && q.world.weather) : k.when === 'friends' ? questFriends(q) : false;
  if (on) return { dust: PERK_DUST, line: who + PERK_DUST + ' more stardust for a ' + PERK_WHEN[k.when] + '.' };
  if (k.dust) return { dust: PERK_ANY, line: who + PERK_ANY + ' more stardust.' };
  return null;
}
/* Where counting starts for the next form: berries eaten and visits so far. */
const shiftMark = () => ({ at: Date.now(), ate: Object.assign({}, S.pet.ate || {}), visits: Object.assign({}, formVisits()), q: Object.fromEntries(Object.values(LEVER_KEY).map(k => [k, leverNow(k)])) });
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
  const since = p.since || shiftMark(), X = LEARNT_ONLY[el], how = FORMS[el] && FORMS[el].how;
  if (how) {   // a form of a later circle: two things of its own, counted since its last form
    const needs = how.map(h => { let got;
      if (h.k === 'berries') got = ((p.ate || {})[h.el] || 0) - (since.ate[h.el] || 0);
      else if (h.k === 'visits') { const w = formWorld(h.el).id; got = (formVisits()[w] || 0) - (since.visits[w] || 0); }
      else { const k = LEVER_KEY[h.k]; got = leverNow(k) - ((since.q || {})[k] !== undefined ? since.q[k] : leverNow(k)); }
      return Object.assign({ got: Math.max(0, Math.min(h.n, got)) }, h); });
    return { needs, ok: needs.every(h => h.got >= h.n), part: needs.reduce((a, h) => a + h.got / h.n, 0) / needs.length };
  }
  if (X) { const n = Math.max(0, (S.j[X.key] || 0) - ((since.q || {})[X.key] || 0)); return { n, of: X.n, what: X.what, ok: n >= X.n, part: Math.min(1, n / X.n) }; }
  const w = formWorld(el).id;
  const b = Math.max(0, ((p.ate || {})[el] || 0) - (since.ate[el] || 0)), v = Math.max(0, (formVisits()[w] || 0) - (since.visits[w] || 0));
  return { b, v, ok: b >= SHIFT_BERRIES && v >= SHIFT_VISITS, part: (Math.min(b, SHIFT_BERRIES) / SHIFT_BERRIES + Math.min(v, SHIFT_VISITS) / SHIFT_VISITS) / 2 };
}
/* The forms still to learn, nearest first; the Prismheart only for a Glimmerkin that can become one. */
function shiftLeft() {
  const p = S.pet, have = new Set(formsOf(p)), fam = familyForms();
  return circlesOpen().flatMap(c => c.forms).filter(el => el !== 'prism' || prismOpen()).filter(el => !have.has(el)).map(el => ({ el, ...shiftProgress(el) }))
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
  openSheet('<h2>A new form</h2><div style="display:flex;justify-content:center"><canvas data-ic="form:' + f.el + '" data-size="120"></canvas></div><p>' + esc(p.name) + ' has learnt the <b>' + FORMS[f.el].name + '</b>, with ' + FORMS[f.el].text + '. ' + (newToFamily ? 'It is new to the family.' : 'The family has had it before.') + '</p><p class="dim">Worn, it gives ' + perkText(f.el).replace(/^./, ch => ch.toLowerCase()) + '</p>' + (newToFamily ? '<div class="card"><canvas data-ic="pennant:' + f.el + '" data-size="46"></canvas><div class="tx"><strong>A pennant for the nest, and ' + FORM_DUST + ' stardust</strong><small>Every form new to the family hangs a pennant in its colour on the bunting over the nest.</small></div></div>' : '') + '<p class="dim">It now knows ' + p.forms.length + ' forms. Tap its stage in the top panel to change which one it wears.</p>' +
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
  const cn = circleNow(), famLine = 'The family has ' + circleHad(cn) + ' of the 10 forms in ' + circleTitle(cn) + '.', all = circlesOpen().flatMap(c => c.forms);
  const tag = t => ' <small class="ctag">· ' + t + '</small>';
  const famTag = el => fam.has(el) ? 'the family has it' + (firsts[el] ? ': ' + esc(firsts[el].name) : '') : '';
  let h = '<h2>Mythic forms · ' + circleWord(cn.n) + '</h2>';
  if (pf) {
    const learnt = formsOf(p), left = shiftLeft();
    h += '<p>' + esc(p.name) + ' is a ' + FORMS[pf].name + ', with ' + FORMS[pf].text + ', and has learnt ' + nOf(learnt.length, 'form') + '. ' + famLine + (learnt.length > 1 ? ' Tap a form it has learnt to wear it.' : '') + '</p>';
    h += '<h3>Learnt</h3><div class="grid">' + learnt.map(el => '<button class="cell' + (el === pf ? ' on' : '') + '" data-do="wear" data-el="' + el + '"' + (el === pf ? ' aria-pressed="true"' : '') + '><canvas data-ic="form:' + el + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span><em>' + (el === pf ? 'wearing' : 'wear') + '</em></button>').join('') + '</div>';
    h += '<h3>What each gives</h3><p class="dim">The form it wears gives a small gift at the end of every successful quest.</p><ul class="perks">' + learnt.map(el => '<li' + (el === pf ? ' class="on"' : '') + '><b>' + FORMS[el].name + '</b>: ' + perkText(el) + '</li>').join('') + '</ul>';
    if (left.length) h += '<h3>Learning next</h3><p class="dim">Counted since it learnt the ' + FORMS[learnt[learnt.length - 1]].name + '. One of the six is learnt with ' + SHIFT_BERRIES + ' of its berries eaten and ' + SHIFT_VISITS + ' visits to its world type; the last three of the circle are learnt on quests.' + (cn.n > 1 ? ' Each form of a later circle is learnt with two things of its own.' : '') + '</p><div class="list">' + left.map(f => {
      const t = f.ok ? 'ready' : famTag(f.el), line = f.needs ? f.needs.map(needLine).join(' · ') : f.prism ? 'Needs the Prismheart\'s three conditions, over its whole life.' : f.what ? f.n + ' of ' + f.of + ' ' + f.what + (f.el === 'storm' && !unlocked('weather') ? '. Weather comes after fourteen quests.' : '') : f.b + ' of ' + SHIFT_BERRIES + ' ' + plural(BERRY[f.el]) + ' · ' + f.v + ' of ' + SHIFT_VISITS + ' ' + formWorld(f.el).name + ' worlds';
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
  if (fam.size) h += '<h3>The family has</h3><div class="grid">' + all.filter(el => fam.has(el)).map(el => '<div class="cell"><canvas data-ic="' + (firsts[el] ? firsts[el].ic : 'berry:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (firsts[el] ? '<em>' + esc(firsts[el].name) + '</em>' : '') + '</div>').join('') + '</div>';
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
    const g = shiftLeft().find(f => f.needs && f.needs.some(h => h.k === 'visits' && h.el === B.el && h.got < h.n));
    if (g && (formsOf(p).includes(B.el) || shiftProgress(B.el).v >= SHIFT_VISITS)) { const h = g.needs.find(h => h.k === 'visits');
      return '<span class="fmark" style="color:' + formColour(g.el, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Learning the ' + FORMS[g.el].name + ': ' + h.got + ' of ' + h.n + ' visits</span>'; }
    if (formsOf(p).includes(B.el)) return ''; const f = shiftProgress(B.el); if (f.v >= SHIFT_VISITS) return '';
    return '<span class="fmark" style="color:' + hsl(EL_HUE[B.el], 85, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Learning the ' + FORMS[B.el].name + ': ' + f.v + ' of ' + SHIFT_VISITS + ' visits</span>';
  }
  if (petLevel(p.xp) < COMPASS_MARKS_AT) return '';
  const lean = formFor(p, formVisits()), fam = familyForms();
  return '<span class="fmark" style="color:' + hsl(EL_HUE[B.el], 85, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Towards the ' + FORMS[B.el].name + (B.el === lean ? ' (leaning)' : fam.has(B.el) ? ' (the family has it)' : '') + '</span>';
}
$('#stage-tag').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; sfx('chirp'); openCompass(); });
/* ---------- circle one complete (4.2.4) ---------- */
const circleHad = c => (c || circlesOpen()[0]).forms.filter(el => familyForms().has(el)).length;
/* Earned once, the moment the family has all ten forms of circle one. Saved in `circles`, one entry per circle. */
function checkCircle() {
  S.circles = S.circles || []; const c = circleNow(); if (circleHad(c) < c.forms.length) return false;
  const firsts = crestFirsts(), at = S.formAt || {}, mine = Object.values(firsts).filter(f => c.forms.includes(f.form)), last = mine.reduce((a, f) => ((at[f.form] || {}).at || 0) >= ((at[a.form] || {}).at || 0) ? f : a, mine[mine.length - 1]);
  S.circles.push({ at: Date.now(), by: last.name, form: last.form, told: false }); S.dust += CIRCLE_DUST; if (c.n === 1) giveThing('wear:sash');
  circlesOpen(); save(); updateHud();   // the next circle opens
  return true;
}
function tellCircle() {
  const i = (S.circles || []).findIndex(c => !c.told), c = S.circles && S.circles[i]; if (!c || scene !== 'home' || !ui.sheet.hidden) return false;
  c.told = true; save(); sfx('win'); const fs = crestFirsts(), cs = circlesOpen(), done = cs[i], next = cs[i + 1], name = circleWord(done.n);
  const gift = done.n === 1 ? CIRCLE_DUST + ' stardust, a gem for the crest, and the circle sash for the wardrobe: gold, with a jewel of every form.' : CIRCLE_DUST + ' stardust.';
  const nextCard = next ? '<div class="card lead"><canvas data-ic="form:' + next.forms[0] + '" data-size="52"></canvas><div class="tx"><strong>Circle ' + (NUMS[next.n - 1] || next.n) + ' has opened: the ' + esc(next.name) + ' circle</strong><small>Ten new forms, made for your nest alone. A Mythic learns each with two things of its own; the form compass shows them.</small></div></div>' : '';
  openSheet('<h2>' + name.replace(/^c/, 'C') + ' is complete</h2><p>With ' + esc(c.by) + ' a ' + FORMS[c.form].name + ', your family has had every one of the ten forms in ' + (done.n === 1 ? 'circle one' : 'the ' + esc(done.name) + ' circle') + '.</p><div class="grid">' + done.forms.map(el => '<div class="cell"><canvas data-ic="' + (fs[el] ? fs[el].ic : 'form:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (fs[el] ? '<em>' + esc(fs[el].name) + '</em>' : '') + '</div>').join('') + '</div>' +
    '<div class="card"><canvas data-ic="crest" data-size="52"></canvas><div class="tx"><strong>A gift from the family</strong><small>' + gift + '</small></div></div>' + nextCard + '<div class="btns"><button class="btn main" data-do="ok">Wonderful</button></div>', { ok: closeSheet });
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
  const fam = familyForms(), forms = circleNow().forms; if (!fam.size) return;
  const y0 = topIn + (roomsOpen() ? 50 : 18), x0 = 20, x1 = VW - 20, sag = 22, n = forms.length, pw = Math.min(16, (x1 - x0) / n * 0.6);
  const at = u => y0 + sag * 4 * u * (1 - u);
  c.strokeStyle = 'rgba(240,220,180,.7)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; i ? c.lineTo(x0 + (x1 - x0) * u, at(u)) : c.moveTo(x0, at(0)); } c.stroke();
  forms.forEach((f, i) => { const u = (i + 0.5) / n, sw = H.still ? 0 : Math.sin(T * 1.6 + i) * 0.6; drawPennant(c, x0 + (x1 - x0) * u + sw, at(u), pw, f, fam.has(f)); });
}
/* The hall's wall in the sleeping nook: a frame for each form, with the Glimmerkin that first brought it home. */
function drawHallWall(c, H, y, A) {
  const fs = crestFirsts(), forms = circleNow().forms, n = forms.length, gap = 6, fw = Math.min(28, (VW - 24 - gap * (n - 1)) / n), fh = fw * 1.25, x0 = VW / 2 - (n * fw + (n - 1) * gap) / 2;
  if (!Object.keys(fs).length) return;
  forms.forEach((f, i) => { const x = x0 + i * (fw + gap), had = fs[f];
    c.fillStyle = had ? 'rgba(52,32,20,.95)' : 'rgba(52,32,20,.45)'; rrect(c, x, y, fw, fh, 4); c.fill(); c.strokeStyle = had ? '#d9a44a' : 'rgba(217,164,74,.45)'; c.lineWidth = 2; rrect(c, x, y, fw, fh, 4); c.stroke();
    if (had) drawCreature(c, petLook(Object.assign({}, hallMember(had), { form: f, wear: null, crown: null })), x + fw / 2, y + fh * 0.9, fw * 0.5, 0, { still: true, noShadow: true });
    else { c.fillStyle = 'rgba(255,255,255,.4)'; c.font = '800 ' + Math.round(fw * 0.5) + 'px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + fw / 2, y + fh / 2); } });
  H.hallHit = { x: x0 - 6, y: y - 6, w: n * fw + (n - 1) * gap + 12, h: fh + 12 };
}
/* The Glimmerkin a first in crestFirsts stands for. */
const hallMember = f => f.ic.startsWith('elderform:') ? S.elders[+f.ic.split(':')[1]] || S.pet : S.pet;
function hallHint(el) {
  const how = FORMS[el].how; if (how) return 'Learnt with ' + how.map(needLine).join(' and ') + '.';
  const X = LEARNT_ONLY[el]; if (X) return 'Learnt with ' + X.n + ' ' + X.what + '.';
  if (el === 'prism') return 'Every kind of berry eaten evenly, and every world type visited, once the family has all six.';
  return BERRY[el] + 's and ' + formWorld(el).name + ' worlds.';
}
function openHall(back) {
  const fs = crestFirsts(), at = S.formAt || {}, cs = circlesOpen().slice().reverse();
  const frame = f => { const m = fs[f], a = at[f]; return '<div class="cell hall' + (m ? '' : ' unk') + '"><canvas data-ic="' + (m ? m.ic : 'form:' + f) + '" data-size="52"></canvas><span>' + FORMS[f].name + '</span><small>' + (m ? esc(m.name) + (a ? ' · ' + shortDate(a.at) : '') : esc(hallHint(f))) + '</small></div>'; };
  openSheet('<h2>The hall of forms</h2><p class="dim">Each frame holds the Glimmerkin that first brought that form home.</p>' + cs.map(c => (cs.length > 1 ? '<h3>' + (c.n === 1 ? 'Circle one' : circleWord(c.n).replace(/^c/, 'C') + ' · the ' + esc(c.name) + ' circle') + '</h3>' : '') + '<p class="dim">' + (cs.length > 1 ? '' : 'Circle one · ') + c.forms.filter(f => fs[f]).length + ' of ' + c.forms.length + '</p><div class="grid">' + c.forms.map(frame).join('') + '</div>').join('') +
    '<div class="btns"><button class="btn main" data-do="ok">' + (back ? back.label : 'Close') + '</button></div>', { ok: () => back ? back.go() : closeSheet() });
}
const shortDate = t => { const d = new Date(t); return d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'short' }) + (d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()); };
