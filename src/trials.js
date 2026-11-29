/* ===== Trials (section 4.4.17): a small sealed room behind a stone arch, off the way =====
   A trial can be failed, but never the quest: three tries, each showing what was right, and a trial that seals is
   sealed for that world only. Nothing is lost by it. A won trial gives a badge and stardust. Each world type will have
   a trial of its own (TRIALS in src/core.js); the rune lock, in Stonesong, is the first. */
const TRIAL_DUST = 15;   // stardust for a won trial
const RUNE_ORD = ['first', 'second', 'third'];
const runeName = k => KINDS[k].label;
function runeClue(c) {
  if (c.t === 'pos') return 'The ' + RUNE_ORD[c.i] + ' rune is ' + runeName(c.k) + '.';
  if (c.t === 'notpos') return runeName(c.k) + ' is in the lock, but not ' + RUNE_ORD[c.i] + '.';
  if (c.t === 'next') return runeName(c.b) + ' comes straight after ' + runeName(c.a) + '.';
  if (c.t === 'before') return runeName(c.a) + ' comes somewhere before ' + runeName(c.b) + '.';
  if (c.t === 'in') return runeName(c.a) + ' and ' + runeName(c.b) + ' are both in the lock.';
  return 'Neither ' + runeName(c.a) + ' nor ' + runeName(c.b) + ' is in the lock.';
}
const trialsOpen = () => unlocked('trials');
function trialOf(q) { const w = q.world; return w.trial ? w.cells[w.trial.y * w.W + w.trial.x].trial : null; }
// stepping onto a carved stone reads its clue
function trialStep(q, k) {
  const c = q.world.cells[k], T = trialOf(q); if (!c.rune || !T || T.id !== 'rune') return;
  T.found = T.found || []; const first = !T.found.includes(c.rune); if (first) T.found.push(c.rune);
  toast('A carved stone: ' + runeClue(T.clues[c.rune - 1]) + (first ? ' (' + T.found.length + ' of 3 found)' : ''), 5200); if (first) sfx('tinkle');
}
const runeSlot = (k, mark, attrs) => '<span class="rslot' + (k ? ' f' : '') + '"' + (attrs || '') + '>' + (k ? '<canvas data-ic="kind:' + k + '" data-size="38"></canvas>' : '') + (mark ? '<i class="rmk ' + mark + '"></i>' : '') + '</span>';
function triesDots(T) { let s = '<div class="rtries">'; for (let i = 0; i < TRIAL_TRIES; i++) s += '<b' + (i < TRIAL_TRIES - T.tries ? '' : ' class="u"') + '></b>'; return s + '</div>'; }
function openTrial(k, prev) {
  const q = Q, w = q.world, [x, y] = qXY(k), T = w.cells[k].trial, reach = nearIn(w, prev || flood(w, q.px, q.py, q), x, y) >= 0;
  if (T.done) { toast(TRIALS[T.id].name + ' is won. Its arch stands open.'); return; }
  if (T.sealed) { toast(TRIALS[T.id].name + ' is sealed in this world. The next world may have a trial of its own.', 3600); return; }
  const left = TRIAL_TRIES - T.tries, found = (T.found || []).slice().sort();
  let h = '<h2>' + esc(TRIALS[T.id].name) + '</h2><p>Set three runes, each a little\'s kind, in the right order. The carved stones around this world tell you how.</p>' + triesDots(T) + '<p class="dim" style="text-align:center;margin:0 0 6px">' + left + (left === 1 ? ' try left' : ' tries left') + '</p>';
  T.past.forEach((p, i) => { h += '<div class="rrow"><span class="n">Try ' + (i + 1) + '</span>' + p.try.map((r, j) => runeSlot(r, p.marks[j])).join('') + '</div>'; });
  if (T.past.length) h += '<div class="rlegend"><span><i class="rmk ok"></i>Right place</span><span><i class="rmk near"></i>In the lock, wrong place</span><span><i class="rmk no"></i>Not in it</span></div>';
  h += '<div class="rrow"><span class="n">Try ' + (T.tries + 1) + '</span>' + [0, 1, 2].map(i => runeSlot(T.sel[i], '', T.sel[i] ? ' data-do="un" data-i="' + i + '" role="button" aria-label="Take out ' + runeName(T.sel[i]) + '"' : '')).join('') + '</div>';
  h += '<div class="rpick">' + RUNE_KINDS.map(r => '<button class="rslot f" data-do="pick" data-k="' + r + '"' + (T.sel.includes(r) || T.sel.length >= 3 ? ' disabled' : '') + ' aria-label="' + runeName(r) + '"><canvas data-ic="kind:' + r + '" data-size="38"></canvas></button>').join('') + '</div>';
  h += '<h3>Carved stones · ' + found.length + ' of 3 found</h3>' + (found.length ? '<ul class="plain">' + found.map(n => '<li>' + esc(runeClue(T.clues[n - 1])) + '</li>').join('') + '</ul>' : '<p class="dim">None found yet. They lie on the ground around this world: step on one to read it.</p>');
  h += '<p class="dim">' + (reach ? 'If the lock seals, nothing is lost: the quest carries on.' : 'No way to the arch yet. Clear a way first.') + '</p><div class="btns"><button class="btn" data-do="x">Leave it for now</button><button class="btn main" data-do="go"' + (T.sel.length === 3 && reach ? '' : ' disabled') + '>Try this order</button></div>';
  openSheet(h, {
    x: closeSheet,
    pick: d => { if (T.sel.length < 3 && !T.sel.includes(d.k)) { T.sel.push(d.k); sfx('pick'); } openTrial(k, prev); },
    un: d => { T.sel.splice(+d.i, 1); openTrial(k, prev); },
    go: () => { if (Q === q) tryRune(k); }
  });
}
function tryRune(k) {
  const q = Q, w = q.world, T = w.cells[k].trial; if (!T || T.done || T.sealed || T.sel.length !== 3) return;
  const marks = runeMarks(T.ans, T.sel), [x, y] = qXY(k), [mx, my] = cellMid(x, y);
  if (!T.tries) S.j.trials.tried++;
  T.tries++; T.past.push({ try: T.sel.slice(), marks }); T.sel = []; q.acted = true;
  if (marks.every(m => m === 'ok')) {
    T.done = true; S.j.trials.won++; S.j.trials.kinds[T.id] = (S.j.trials.kinds[T.id] || 0) + 1; q.loot.dust += TRIAL_DUST;
    for (let i = 0; i < 3; i++) burst(mx, my, 12, i * 120 + 40, { kind: 'star', v: 160, size: 6, life: 1 }); sfx('win'); updateQuestHud(); save();
    openSheet('<h2>' + esc(TRIALS[T.id].name) + ' opens</h2><div class="rrow" style="justify-content:center">' + T.past[T.past.length - 1].try.map(r => runeSlot(r, 'ok')).join('') + '</div><div class="card"><canvas data-ic="trial:' + T.id + ':won" data-size="56"></canvas><div class="tx"><strong>A trial badge</strong><small>Worked out in ' + T.tries + (T.tries === 1 ? ' try' : ' tries') + '. Your badges are in the journal.</small></div></div><div class="loot"><span><canvas data-ic="shard" data-size="26"></canvas>' + TRIAL_DUST + ' stardust</span></div><div class="btns"><button class="btn main" data-do="x">Carry on</button></div>', { x: closeSheet });
    return;
  }
  if (T.tries >= TRIAL_TRIES) {
    T.sealed = true; sfx('no'); updateQuestHud(); save();
    openSheet('<h2>' + esc(TRIALS[T.id].name) + ' is sealed</h2><p>Three tries, and the runes did not fall into place. The right order was:</p><div class="rrow" style="justify-content:center">' + T.ans.map(r => runeSlot(r, 'ok')).join('') + '</div><p>Nothing is lost. Your quest carries on, and the next world may have a trial of its own.</p><p class="dim">Trials tried: ' + S.j.trials.tried + ' · badges won: ' + S.j.trials.won + '</p><div class="btns"><button class="btn main" data-do="x">Carry on</button></div>', { x: closeSheet });
    return;
  }
  sfx('no'); save(); openTrial(k);
}
/* Drawing: the arch in its wall, and the carved stones on the floor. */
function drawTrialArch(c, X, Y, s, t, T, icon) {
  const cx = X + s / 2, by = Y + s * 0.96, won = T && T.done, shut = T && T.sealed;
  c.save(); c.lineJoin = 'round';
  if (!shut) glow(c, cx, Y + s * 0.55, s * 0.75, won ? 46 : 270, 90, 70, won ? 0.55 : 0.32 + (icon ? 0 : 0.1 * Math.sin(t * 2.4)));
  c.fillStyle = shut ? '#5c566c' : '#7b7290'; c.strokeStyle = '#2f2944'; c.lineWidth = Math.max(1.5, s * 0.035);
  c.beginPath(); c.moveTo(X + s * 0.08, by); c.lineTo(X + s * 0.08, Y + s * 0.5); c.arc(cx, Y + s * 0.5, s * 0.42, Math.PI, 0); c.lineTo(X + s * 0.92, by); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * s * 0.26, Y + s * 0.5 + Math.sin(a) * s * 0.26); c.lineTo(cx + Math.cos(a) * s * 0.42, Y + s * 0.5 + Math.sin(a) * s * 0.42); c.stroke(); }
  const g = c.createLinearGradient(0, Y + s * 0.3, 0, by); g.addColorStop(0, won ? '#ffe7a0' : '#1d1638'); g.addColorStop(1, won ? '#f2b84b' : '#2c2350'); c.fillStyle = g;
  c.beginPath(); c.moveTo(cx - s * 0.25, by); c.lineTo(cx - s * 0.25, Y + s * 0.52); c.arc(cx, Y + s * 0.52, s * 0.25, Math.PI, 0); c.lineTo(cx + s * 0.25, by); c.closePath(); c.fill();
  if (shut) { c.strokeStyle = '#8b6fb0'; c.lineWidth = Math.max(1.5, s * 0.05); c.beginPath(); c.moveTo(cx - s * 0.18, Y + s * 0.48); c.lineTo(cx + s * 0.18, by - s * 0.06); c.moveTo(cx + s * 0.18, Y + s * 0.48); c.lineTo(cx - s * 0.18, by - s * 0.06); c.stroke(); }
  else { c.fillStyle = won ? '#fff' : '#c7a8ff'; starPath(c, cx, Y + s * 0.68, s * 0.09, s * 0.04, 4, 0); c.fill(); }
  c.restore();
}
function drawRuneStone(c, X, Y, s, t, read) {
  // a round flat stone set into the floor, a glowing rune cut into it: violet until read, then quiet
  const cx = X + s / 2, cy = Y + s * 0.58, rx = s * 0.34, ry = s * 0.22; c.save();
  if (!read) glow(c, cx, cy, s * 0.46, 270, 90, 70, 0.3 + 0.12 * Math.sin(t * 3 + X));
  c.fillStyle = '#4a4262'; c.beginPath(); c.ellipse(cx, cy + s * 0.04, rx, ry, 0, 0, TAU); c.fill();
  c.fillStyle = read ? '#8d86a3' : '#a79fc2'; c.strokeStyle = '#2f2944'; c.lineWidth = Math.max(1, s * 0.025);
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = read ? '#5d5476' : '#f0e4ff'; c.lineWidth = Math.max(1.2, s * 0.04); c.lineCap = 'round';
  if (!read) { c.shadowColor = '#c7a8ff'; c.shadowBlur = s * 0.12; }
  c.beginPath(); c.moveTo(cx - s * 0.12, cy + s * 0.08); c.lineTo(cx, cy - s * 0.12); c.lineTo(cx + s * 0.12, cy + s * 0.08); c.moveTo(cx - s * 0.07, cy); c.lineTo(cx + s * 0.07, cy); c.stroke();
  c.restore();
}
// the journal's trial badges
function trialsJournal(cell) {
  if (!trialsOpen()) return ''; const j = S.j.trials;
  return '<h3>Trials · ' + j.won + ' won of ' + j.tried + ' tried</h3><div class="grid">' + TRIAL_IDS.map(id => cell('trial:' + id + ':won', TRIALS[id].name, j.kinds[id], '×' + (j.kinds[id] || 0))).join('') + '</div>';
}
