/* ---------- the form compass (4.2.2) ----------
   Which Mythic form the Glimmerkin leans towards, how far behind each other form is and what would take it into the
   lead, the forms the family already has, and the Prismheart's three conditions. Opened by tapping the stage name in
   the top panel or from the journal. One bond level before Mythic, a sheet says once which form it will become, and
   until then each portal in Where to? says which form it pulls towards. */
const COMPASS_MARKS_AT = 6;   // the bond level from which Where to? marks portals with their form
const COMPASS_AHEAD_AT = 9;   // the bond level of the heads-up
const COMPASS_MOST = 60;      // how many berries or worlds the compass looks ahead before it says "a long way"
const formWorld = el => BIOMES.find(b => b.el === el);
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
  const famLine = 'The family has ' + sixHad() + ' of the 6 forms' + (fam.has('prism') ? ' and the Prismheart' : '') + '.';
  const tag = t => ' <small class="ctag">· ' + t + '</small>';
  const famTag = el => fam.has(el) ? 'the family has it' + (firsts[el] ? ': ' + esc(firsts[el].name) : '') : '';
  let h = '<h2>Mythic forms</h2>';
  if (pf) {
    h += '<p>' + esc(p.name) + ' became a ' + FORMS[pf].name + ', with ' + FORMS[pf].text + '. ' + famLine + ' Each new generation reaches a form of its own, from the berries it eats and the worlds it visits.</p>';
  } else {
    h += '<p>' + esc(p.name) + ' is at bond level ' + L + '. At level 10 it becomes a Mythic, and right now it leans towards the <b>' + FORMS[lean].name + '</b>' + (fam.has(lean) ? ', a form the family already has.' : ', a form the family does not have yet.') + ' ' + famLine + '</p>';
    if (po) h += '<h3>The Prismheart</h3><p class="dim">Born under the six-form crest, ' + esc(p.name) + ' can become the seventh form' + (lean === 'prism' ? ', and is on course to.' : ' if all three hold when it reaches level 10.') + '</p>' + prismChecklist();
    const race = formRace(), top = race[0].score;
    h += '<h3>Which form it becomes</h3><p class="dim">Each berry eaten pulls towards its form, more while it is a recent favourite, and each visit to a world type pulls towards that world\'s form.</p><div class="list">' + race.map(r => {
      const lead = r.lead && lean !== 'prism', gap = Math.round(lead ? r.score - race[1].score : top - r.score);
      const line = lead ? (gap >= 1 ? 'Ahead by ' + gap + '.' : 'Only just ahead.') : (gap >= 1 ? gap + ' behind.' : 'Level, but behind on the tie.') + (fam.has(r.el) ? '' : ' ' + catchUpLine(r.el));
      const t = lead ? 'leaning' : famTag(r.el);
      return '<div class="card' + (lead ? ' lead' : '') + '"><canvas data-ic="form:' + r.el + '" data-size="48"></canvas><div class="tx"><strong>' + FORMS[r.el].name + (t ? tag(t) : '') + '</strong><small>' + line + '</small><span class="bar"><i style="width:' + Math.round(100 * (top ? Math.max(0, r.score) / top : 0)) + '%"></i></span></div></div>';
    }).join('') + '</div>';
  }
  if (fam.size) h += '<h3>The family has</h3><div class="grid">' + ELS.concat(['prism']).filter(el => fam.has(el)).map(el => '<div class="cell"><canvas data-ic="' + (firsts[el] ? firsts[el].ic : 'berry:' + el) + '" data-size="44"></canvas><span>' + FORMS[el].name + '</span>' + (firsts[el] ? '<em>' + esc(firsts[el].name) + '</em>' : '') + '</div>').join('') + '</div>';
  openSheet(h + '<div class="btns"><button class="btn main" data-do="ok">' + (back ? back.label : 'Close') + '</button></div>', { ok: () => back ? back.go() : closeSheet() });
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
  const p = S.pet; if (p.form || petLevel(p.xp) < COMPASS_MARKS_AT) return '';
  const B = BIOMES.find(b => b.id === biome); if (!B) return '';
  const lean = formFor(p, formVisits()), fam = familyForms();
  return '<span class="fmark" style="color:' + hsl(EL_HUE[B.el], 85, 74) + '"><canvas data-ic="berry:' + B.el + '" data-size="16" aria-hidden="true"></canvas>Towards the ' + FORMS[B.el].name + (B.el === lean ? ' (leaning)' : fam.has(B.el) ? ' (the family has it)' : '') + '</span>';
}
$('#stage-tag').addEventListener('click', () => { unlockAudio(); ui.tray.hidden = true; sfx('chirp'); openCompass(); });
