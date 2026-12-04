/* ===== The cooking pot (section 4.3.4): berries cooked into treats from recipes. A wrong mix makes mush. =====
   Recipes are found after quests in their own world type, or by cooking the right three berries without knowing
   them. A treat is eaten by the Glimmerkin: some do their good at once, some on the next quest. */
const RECIPES = {
  jelly: { name: 'Glowdrop jelly', mix: ['tide', 'glow', 'glow'], home: 'gloamglass', does: 'Joy fills to the top.' },
  toffee: { name: 'Ember toffee', mix: ['ember', 'ember', 'gale'], home: 'emberfall', does: 'Belly fills to the top.' },
  tart: { name: 'Tideplum tart', mix: ['tide', 'tide', 'bloom'], home: 'tidehollow', does: 'Rest goes up by 40.' },
  crumble: { name: 'Mossfig crumble', mix: ['bloom', 'bloom', 'stone'], home: 'mossroot', does: 'On the next quest every little carries one more spark.' },
  pie: { name: 'Pebble pie', mix: ['stone', 'stone', 'ember'], home: 'stonesong', does: 'The next quest brings 15 more stardust home.' },
  cake: { name: 'Cloudpuff cake', mix: ['gale', 'gale', 'glow'], home: 'cloudspire', does: 'Belly and Joy each go up by 30.' }
};
const RECIPE_IDS = Object.keys(RECIPES), RECIPE_FIND = 0.4, PIE_DUST = 15, MUSH = { name: 'Mush', does: 'Nothing much, but it is eaten all the same: Joy goes up by 5.' };
const potOpen = () => unlocked('pot');
const mixKey = m => m.slice().sort((a, b) => ELS.indexOf(a) - ELS.indexOf(b)).join();
const recipeFor = m => RECIPE_IDS.find(id => mixKey(RECIPES[id].mix) === mixKey(m)) || null;
function ensurePot() { if (!S.pot) S.pot = { known: ['jelly'], treats: {}, next: { spark: 0, dust: 0 }, sel: [], cooked: 0, mush: 0 }; return S.pot; }
function openPot(msg) {
  const P = ensurePot(), st = !ui.sheet.hidden && ui.sheet.querySelector('.potsheet') ? ui.sheet.scrollTop : 0;
  const used = el => P.sel.filter(b => b === el).length, left = el => (S.pantry[el] || 0) - used(el);
  let h = '<div class="potsheet"><h2>The cooking pot</h2><p>Cook three berries into a treat for ' + esc(S.pet.name) + '. Recipes are found after quests in their own world type. A wrong mix makes mush.</p>';
  if (msg) h += '<p class="note">' + msg + '</p>';
  const have = RECIPE_IDS.filter(id => P.treats[id] > 0).concat(P.treats.mush > 0 ? ['mush'] : []);
  if (have.length) {
    h += '<h3>Treats</h3>' + have.map(id => { const R = RECIPES[id] || MUSH; return '<div class="card"><canvas data-ic="treat:' + id + '" data-size="44"></canvas><div class="tx"><strong>' + esc(R.name) + ' ×' + P.treats[id] + '</strong><small>' + esc(R.does) + '</small></div><button class="btn" data-do="eat" data-id="' + id + '">Eat</button></div>'; }).join('');
  }
  if (P.next.spark || P.next.dust) h += '<p class="dim">For the next quest: ' + [P.next.spark ? 'every little carries one more spark' : '', P.next.dust ? P.next.dust + ' more stardust home' : ''].filter(Boolean).join(' and ') + '.</p>';
  h += '<h3>In the pot</h3><div class="rrow">' + [0, 1, 2].map(i => berrySlot(P.sel[i], P.sel[i] ? ' data-do="un" data-i="' + i + '" role="button" aria-label="Take out ' + BERRY[P.sel[i]] + '"' : '')).join('') + '<small>' + (P.sel.length < 3 ? 'Add ' + ['three berries', 'two more', 'one more'][P.sel.length] + '.' : 'Ready to cook.') + '</small></div>';
  h += '<div class="rpick">' + ELS.map(el => '<button class="rslot f" data-do="pick" data-k="' + el + '"' + (left(el) <= 0 || P.sel.length >= 3 ? ' disabled' : '') + ' aria-label="' + BERRY[el] + ', ' + Math.max(0, left(el)) + ' left"><canvas data-ic="berry:' + el + '" data-size="38"></canvas><em class="rn">×' + Math.max(0, left(el)) + '</em></button>').join('') + '</div>';
  const known = RECIPE_IDS.filter(id => P.known.includes(id)), lost = RECIPE_IDS.filter(id => !P.known.includes(id));
  h += '<h3>Recipes · ' + known.length + ' of ' + RECIPE_IDS.length + '</h3>' + known.map(id => {
    const R = RECIPES[id];
    return '<div class="card"><span class="rrow potmix">' + R.mix.map(el => berrySlot(el, '')).join('') + '</span><div class="tx"><strong>' + esc(R.name) + '</strong><small>' + esc(R.does) + '</small></div></div>';
  }).join('') + (lost.length ? '<p class="dim" style="margin-top:8px">Still to find: ' + lost.length + ', one after a quest in each of these, or by cooking the right three berries:</p><div class="chips">' + lost.map(id => '<span>' + esc(BIOMES.find(b => b.id === RECIPES[id].home).name) + '</span>').join('') + '</div>' : '');
  h += '<div class="btns"><button class="btn" data-do="empty"' + (P.sel.length ? '' : ' disabled') + '>Empty it</button><button' + btnAttrs('main', P.sel.length === 3 ? '' : 'Put three berries in the pot first. ' + (3 - P.sel.length) + ' more to go.') + ' data-do="cook">Cook it</button></div></div>';
  openSheet(h, {
    pick: d => { if (P.sel.length < 3 && left(d.k) > 0) { P.sel.push(d.k); sfx('pick'); } openPot(); },
    un: d => { P.sel.splice(+d.i, 1); openPot(); },
    empty: () => { P.sel = []; openPot(); },
    cook: () => cookPot(),
    eat: d => eatTreat(d.id)
  });
  if (st) ui.sheet.scrollTop = st;
}
function cookPot() {
  const P = ensurePot(), m = P.sel.slice(); if (m.length !== 3) return;
  if (ELS.some(el => (S.pantry[el] || 0) < m.filter(b => b === el).length)) { P.sel = []; openPot('Those berries are no longer in the pantry. Pick again.'); return; }
  m.forEach(el => { S.pantry[el]--; }); P.sel = []; P.cooked++;
  const id = recipeFor(m); let msg;
  if (id) {
    const fresh = !P.known.includes(id); if (fresh) P.known.push(id);
    P.treats[id] = (P.treats[id] || 0) + 1; sfx('win');
    msg = (fresh ? 'A new recipe! ' : '') + esc(RECIPES[id].name) + ' is ready.';
  } else { P.treats.mush = (P.treats.mush || 0) + 1; P.mush++; sfx('no'); msg = 'That made mush. It will still be eaten.'; }
  save(); updateHud(); openPot(msg);
}
function eatTreat(id) {
  const P = ensurePot(), p = S.pet; if (!(P.treats[id] > 0)) return; P.treats[id]--;
  if (id === 'jelly') p.joy = 100; else if (id === 'toffee') p.belly = 100; else if (id === 'tart') p.rest = Math.min(100, p.rest + 40);
  else if (id === 'cake') { p.belly = Math.min(100, p.belly + 30); p.joy = Math.min(100, p.joy + 30); }
  else if (id === 'crumble') P.next.spark = 1; else if (id === 'pie') P.next.dust += PIE_DUST; else p.joy = Math.min(100, p.joy + 5);
  sfx('chomp'); if (typeof home !== 'undefined' && home.petMood !== undefined) home.petMood = 'happy';
  save(); updateHud(); openPot(esc(p.name) + ' eats the ' + esc((RECIPES[id] || MUSH).name.toLowerCase()) + '. ' + esc((RECIPES[id] || MUSH).does));
}
// a treat's good on the next quest: sparks as it starts, stardust as it ends
function potQuestStart(q) {
  const P = S.pot; if (!P || !(P.next.spark || P.next.dust)) return;
  if (P.next.spark) q.lits.forEach(f => { f.sp++; f.max++; });
  q.potDust = P.next.dust || 0; const said = P.next.spark ? 'Mossfig crumble: every little carries one more spark.' : '';
  P.next = { spark: 0, dust: 0 };
  if (said) setTimeout(() => { if (Q === q && scene === 'quest') toast(said, 3200); }, 300);
}
// after a quest in a recipe's own world type, the recipe may be found
function potAfter(q, success) {
  const out = []; if (q.potDust) out.push('Pebble pie: ' + q.potDust + ' more stardust home.');
  if (!success || !potOpen()) return out; const P = ensurePot();
  const id = RECIPE_IDS.find(i => RECIPES[i].home === q.B.id && !P.known.includes(i));
  if (id && Math.random() < RECIPE_FIND) { P.known.push(id); out.push('You found a recipe: ' + RECIPES[id].name + ', from ' + RECIPES[id].mix.map(el => BERRY[el]).join(', ') + '. Cook it in the pot.'); }
  return out;
}
// a treat's icon: a small bowl with the colours of its berries
function drawTreatIcon(c, s, id) {
  const R = RECIPES[id], cols = R ? R.mix.map(el => POTION_RGB[el]) : [[140, 120, 90], [120, 100, 80], [150, 130, 100]];
  const cx = s / 2, cy = s * 0.58; c.save();
  c.fillStyle = '#e8d8c0'; c.beginPath(); c.ellipse(cx, cy, s * 0.4, s * 0.12, 0, 0, TAU); c.fill();
  cols.forEach((rgb, i) => { c.fillStyle = 'rgb(' + rgb.join(',') + ')'; c.beginPath(); c.arc(cx + (i - 1) * s * 0.17, cy - s * 0.08 - (i === 1 ? s * 0.06 : 0), s * 0.13, 0, TAU); c.fill(); });
  c.fillStyle = '#b48a5a'; c.beginPath(); c.moveTo(cx - s * 0.4, cy); c.quadraticCurveTo(cx, cy + s * 0.42, cx + s * 0.4, cy); c.closePath(); c.fill();
  c.restore();
}
