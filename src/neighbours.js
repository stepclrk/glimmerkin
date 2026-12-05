/* ===== Neighbours (4.4.29) ===== */
/* On the hosted site, a signed-in player has a neighbour code to share. Typing in someone's code asks to be their
   neighbour; once they say yes, each can visit the other's nest (a picture drawn from their save) and send one berry a
   day from the pantry. There is no chat and no free text. Everything goes through the server (server/src/routes/
   neighbours.ts); this file only shows it. A guest, or the game anywhere else, has no neighbours. */
const NB = { data: null, pic: null, told: false, at: 0, away: null, wants: null };
/* Marks: what is left on a visit, with no words. A thank-you goes back by itself when a gift is opened. */
const NBMARKS = { wave: { name: 'A wave', did: 'waved' }, heart: { name: 'A heart', did: 'left a heart' }, flower: { name: 'A flower', did: 'left a flower' }, star: { name: 'A sparkle', did: 'left a sparkle' } };
function drawMark(c, kind, m, s) {
  if (kind === 'heart') { const r = s * 0.2, y = m + s * 0.08; c.fillStyle = '#ff7aa8'; c.beginPath(); c.moveTo(m, y + r * 1.3); c.bezierCurveTo(m - r * 2.4, y - r * 0.3, m - r * 0.9, y - r * 2, m, y - r * 0.6); c.bezierCurveTo(m + r * 0.9, y - r * 2, m + r * 2.4, y - r * 0.3, m, y + r * 1.3); c.fill(); }
  else if (kind === 'star') { glow(c, m, m, s * 0.45, 50, 100, 70, 0.4); c.fillStyle = '#ffe58a'; starPath(c, m, m, s * 0.32, s * 0.13, 4, 0); c.fill(); }
  else if (kind === 'flower') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; c.fillStyle = '#c99cff'; c.beginPath(); c.arc(m + Math.cos(a) * s * 0.17, m + Math.sin(a) * s * 0.17, s * 0.13, 0, TAU); c.fill(); } c.fillStyle = '#ffd56b'; c.beginPath(); c.arc(m, m, s * 0.1, 0, TAU); c.fill(); }
  else if (kind === 'wave') drawCreature(c, petLook(S.pet), m, s * 0.93, s * 0.5, 0, { still: true, noShadow: true, mood: 'happy' });
}
/* A neighbour's creature to draw, from what the server sends (`nestPicture`'s pet): 'a3' is the fourth mark waiting. */
function nbPet(ref) {
  const i = +String(ref).slice(1), P = ref && ref[0] === 'a' && NB.away ? (NB.away[i] || {}).pet : ref && ref[0] === 'n' && NB.data ? (NB.data.neighbours[i] || {}).pet : null;
  return P && P.seed ? Object.assign({}, P, { diet: P.diet || {}, marks: P.marks || [] }) : null;
}
function nbWhen(at) {
  const day = t => { const x = new Date(t); return Math.floor((t - x.getTimezoneOffset() * 60000) / 86400000); }, d = day(Date.now()) - day(at); return Date.now() - at < 3600000 ? 'just now' : d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
}
const nbCan = () => HOSTED && cloudKind === 'server' && !!account && !account.mustChangePassword;
const nbBerry = el => (/^[AEIOU]/.test(BERRY[el]) ? 'an ' : 'a ') + BERRY[el];
function nbFail(e, what) { toast(e && e.code === 'unavailable' ? what + ' needs a connection. Try again when you are online.' : 'Something went wrong. Try again in a moment.', 3600); }
async function nbAsk(method, path, body, quiet) {
  const r = await ask(method, path, body);
  if (!r.ok) { if (!quiet) toast(r.data.message || 'That did not work. Try again in a moment.', 4200); return null; }
  if (r.data.code) {   // a server from before a part was added leaves it out: nothing of that kind, and a sleepover left as it is
    const d = r.data, knows = 'sleep' in d; for (const k of ['neighbours', 'asks', 'gifts', 'news', 'sleepAsks', 'guests']) d[k] = Array.isArray(d[k]) ? d[k] : [];
    if (!knows) d.sleep = null; NB.data = d; if (knows) nbSleepSync(d); nbHeartsSync(d);
  }
  return r.data;
}
/* Once the account is ready, and again on coming back to the game after a while: say what neighbours left, the gifts
   waiting, and who asked. */
async function nbCheck() {
  if (!nbCan() || NB.told) return; NB.told = true; NB.at = Date.now();
  let d; try { d = await nbAsk('GET', '/api/neighbours'); } catch (e) { return; } if (!d) return;
  nbPostWants();
  if ((d.news.length || d.gifts.length || d.sleepAsks.length) && scene === 'home' && ui.sheet.hidden) { nbOpenAway(); nbSleepAsksTold(d); }
  else if (NB.home && scene === 'home' && ui.sheet.hidden) openSleepHome();
  else if (nbTellSleepAsks(d)) { }
  else if (d.asks.length) toast(d.asks[0].username + (d.asks.length > 1 ? ' and others want' : ' wants') + ' to be neighbours. Open the journal, then Neighbours.', 5200);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && NB.told && Date.now() - NB.at > 15 * 60000) { NB.told = false; nbCheck(); } });
/* While the game stays open, a quiet look every few minutes, so a sleepover ask reaches the neighbour and their yes
   reaches the asker without either of them reopening the game. A new ask is told once, by a toast at the nest. */
const NB_LOOK = 4 * 60000;
async function nbLook() {
  if (!nbCan() || !NB.told || document.hidden || NB.looking) return; NB.looking = true;
  const was = JSON.stringify(NB.data); let d = null; try { d = await nbAsk('GET', '/api/neighbours', undefined, true); } catch (e) { } NB.looking = false; if (!d) return;
  if (nbNeighboursOpen()) { if (JSON.stringify(d) !== was) openNeighbours(); nbSleepAsksTold(d); } else nbTellSleepAsks(d);
}
setInterval(nbLook, NB_LOOK);
function nbSleepAsksTold(d) { NB.toldAsks = NB.toldAsks || new Set(); for (const a of d.sleepAsks) NB.toldAsks.add(a.id); }
function nbTellSleepAsks(d) {
  NB.toldAsks = NB.toldAsks || new Set(); const fresh = d.sleepAsks.filter(a => !NB.toldAsks.has(a.id));
  if (!fresh.length || scene !== 'home') return false; nbSleepAsksTold(d);
  toast(fresh[0].from + ' asks if ' + (fresh[0].little.name || 'their little') + ' can stay the night. Open the journal, then Neighbours, to say yes.', 6000); return true;
}
/* The Neighbours sheet is open, and nothing is being typed into it, so it can be drawn again with what is new. */
const nbNeighboursOpen = () => { const c = document.getElementById('nb-code'); return !ui.sheet.hidden && !!c && !c.value && document.activeElement !== c; };
/* While you were away: every mark left since the player last looked, newest first, and the gifts waiting. Seen once
   shown; Wave back leaves today's mark for that neighbour. */
function nbOpenAway(keep) {
  const d = NB.data; if (!d) return;
  if (!keep) { NB.away = d.news.slice(); if (d.news.length) nbAsk('POST', '/api/marks/seen').catch(() => { }); }
  const nb = u => d.neighbours.find(n => n.username === u) || {};
  const row = (m, i) => {
    const pl = m.kind === 'fair' && ROSETTE[+m.item] ? +m.item : 0;
    const t = pl ? { ic: 'rosette:' + pl, what: esc(S.pet.name) + (pl < 4 ? ' came ' + ROSETTE[pl].place : ' took part') + ' at ' + esc(m.from) + '\'s fair', sub: esc(ROSETTE[pl].name) + ' · ' + nbWhen(m.at) } : m.kind === 'thanks' ? { ic: 'berry:' + (KINDS[m.item] ? m.item : 'bloom'), what: esc(m.from) + ' says thank you', sub: 'for the ' + esc(BERRY[m.item] || 'berry') + ' you sent' }
      : { ic: m.pet ? 'nbpet:a' + i : 'mark:' + m.kind, what: esc(m.creature || m.from) + ' ' + (NBMARKS[m.kind] || NBMARKS.wave).did, sub: esc(m.from) + ' · ' + nbWhen(m.at) };
    const mk = nb(m.from).marked, back = NBMARKS[m.kind] && nb(m.from).mutual;
    return '<div class="card"><canvas data-ic="' + t.ic + '" data-size="44"></canvas><span class="tx"><strong>' + t.what + '</strong><small>' + t.sub + '</small></span>' +
      (back ? (mk ? '<span class="tag">' + (mk === 'wave' ? 'Waved' : 'Left a mark') + '</span>' : '<button class="btn" style="flex:none;padding:0 14px" data-do="wave" data-u="' + esc(m.from) + '">Wave back</button>') : '') + '</div>';
  };
  const seen = new Set(), list = (NB.away || []).filter(m => !NBMARKS[m.kind] || !seen.has(m.from + m.kind) && seen.add(m.from + m.kind));
  openSheet('<h2>While you were away</h2><p class="dim">' + (list.length ? 'Your neighbours came by.' : d.gifts.length ? 'Your neighbours sent gifts.' : 'A neighbour asks something.') + '</p><div class="list">' + list.map(m => row(m, NB.away.indexOf(m))).join('') +
    d.sleepAsks.map(a => nbSleepAskRow(a)).join('') +
    (d.gifts.length ? '<button class="card" data-do="gifts"><canvas data-ic="present" data-size="44"></canvas><span class="tx"><strong>' + (d.gifts.length > 1 ? d.gifts.length + ' gifts wait' : 'A gift waits') + ' for you</strong><small>From ' + esc([...new Set(d.gifts.map(g => g.from))].join(', ')) + '. Tap to open.</small></span><span class="tag">Open</span></button>' : '') +
    '</div><div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', {
    ok: () => { closeSheet(); if (NB.home) openSleepHome(); }, gifts: openGifts, syes: x => nbSleepAnswer(x.i, true, () => nbOpenAway(true)), sno: x => nbSleepAnswer(x.i, false, () => nbOpenAway(true)),
    wave: x => nbAsk('POST', '/api/marks', { to: x.u, kind: 'wave' }).then(r => { if (r) { sfx('tinkle'); toast(S.pet.name + ' waves to ' + x.u + '.', 2600); nbOpenAway(true); } }).catch(e => nbFail(e, 'Waving back'))
  });
}
/* refresh: opened from the journal, so it shows what is cached at once and then what the server says now. */
function openNeighbours(refresh) {
  if (!nbCan()) { openSheet('<h2>Neighbours</h2><p>Neighbours visit each other\'s nests and send a gift a day. They need an account, so your Glimmerkin can be found.</p><p class="dim">' + (HOSTED ? 'Sign in or make an account from the home page, then come back here.' : 'Play on glimmerkin.flokr.io with an account to have neighbours.') + '</p><div class="btns"><button class="btn main" data-do="ok">Close</button></div>', { ok: closeSheet }); return; }
  if (!NB.data) { openSheet('<h2>Neighbours</h2><p class="dim">Fetching your neighbours…</p>', {}); nbAsk('GET', '/api/neighbours').then(d => { if (d) openNeighbours(); else closeSheet(); }).catch(e => { closeSheet(); nbFail(e, 'Neighbours'); }); return; }
  if (refresh === true) { const was = JSON.stringify(NB.data); nbAsk('GET', '/api/neighbours', undefined, true).then(d2 => { if (d2 && nbNeighboursOpen()) { if (JSON.stringify(d2) !== was) openNeighbours(); nbSleepAsksTold(d2); } }).catch(() => { }); }
  else nbSleepAsksTold(NB.data);
  const d = NB.data, them = d.neighbours.filter(n => n.mutual), waiting = d.neighbours.filter(n => !n.mutual);
  const row = n => '<div class="card"><canvas data-ic="kin" data-size="44"></canvas><span class="tx"><strong>' + esc(n.creature || n.username) + '</strong><small>' + esc(n.username) + (n.form ? ' · ' + esc(n.form) : '') + '</small>' + nbHeartsLine(n) + '</span></div><div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="visit" data-u="' + esc(n.username) + '">Visit</button>' + (n.gifted ? '<button' + lockedAttrs(nbGiftedWhy(n.username)) + ' data-do="gift" data-u="' + esc(n.username) + '">Gift sent today</button>' : '<button class="btn" data-do="gift" data-u="' + esc(n.username) + '">Send a gift</button>') + (S.sleep ? '' : nbCloseEnough(n) ? '<button class="btn" data-do="sleep" data-u="' + esc(n.username) + '">Sleepover</button>' : '<button' + lockedAttrs(nbSleepWhy(n)) + ' data-do="sleep" data-u="' + esc(n.username) + '">Sleepovers at ' + NBHEARTS_SLEEP + ' hearts</button>') + '<button class="btn" data-do="remove" data-u="' + esc(n.username) + '">Remove</button></div>';
  openSheet('<h2>Neighbours</h2><p class="dim">Give your code to someone you know. When they type it in and you say yes, you can visit each other\'s nests and send a gift a day. Each day you do something for each other adds to your hearts.</p>' +
    '<h3>Your code</h3><p style="font:800 26px Nunito,system-ui,sans-serif;letter-spacing:2px;margin:4px 0 10px;user-select:text;-webkit-user-select:text" id="nb-mine">' + esc(d.code) + '</p>' +
    '<div class="btns" style="margin:0 0 6px">' + (navigator.share ? '<button class="btn main" data-do="share">Share my code</button>' : '') + '<button class="btn' + (navigator.share ? '' : ' main') + '" data-do="copy">Copy my code</button><button class="btn" data-do="newcode">New code</button></div>' +
    '<h3>Add a neighbour</h3><form class="field" id="nb-form"><input id="nb-code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="ABCD-2345" aria-label="Their code"><button class="btn main" style="flex:none;padding:0 18px" type="submit">Add</button></form>' +
    (d.news.length ? '<div class="list"><button class="card" data-do="away"><canvas data-ic="mark:heart" data-size="44"></canvas><span class="tx"><strong>' + (d.news.length > 1 ? d.news.length + ' things' : 'Something') + ' from your neighbours</strong><small>Tap to see who came by.</small></span></button></div>' : '') +
    (d.gifts.length ? '<div class="list"><button class="card" data-do="gifts"><canvas data-ic="present" data-size="44"></canvas><span class="tx"><strong>' + d.gifts.length + (d.gifts.length > 1 ? ' gifts wait' : ' gift waits') + ' for you</strong><small>Tap to open.</small></span></button></div>' : '') +
    nbSleepSection(d) +
    (d.asks.length ? '<h3>Asking to be neighbours</h3>' + d.asks.map(a => '<div class="card"><span class="tx"><strong>' + esc(a.username) + '</strong><small>typed in your code</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn main" data-do="yes" data-u="' + esc(a.username) + '">Say yes</button><button class="btn" data-do="remove" data-u="' + esc(a.username) + '">No thanks</button></div>').join('') : '') +
    '<h3>Your neighbours · ' + them.length + '</h3>' + (them.length ? them.map(row).join('') : '<p class="dim">None yet.</p>') +
    (waiting.length ? '<h3>Waiting for a yes</h3>' + waiting.map(n => '<div class="card"><span class="tx"><strong>' + esc(n.username) + '</strong><small>has your ask</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="remove" data-u="' + esc(n.username) + '">Take it back</button></div>').join('') : '') +
    '<div class="btns"><button class="btn main" data-do="ok">Close</button></div>', {
    ok: closeSheet, gifts: openGifts, away: () => nbOpenAway(), share: () => nbShare(d.code), copy: () => nbCopy(d.code), newcode: () => openNewCode(d.code),
    visit: d2 => nbVisit(d2.u), gift: d2 => openGiftPick(d2.u), sleep: d2 => openSleepPick(d2.u),
    syes: x => nbSleepAnswer(x.i, true, openNeighbours), sno: x => nbSleepAnswer(x.i, false, openNeighbours),
    sback: () => nbAsk('POST', '/api/sleepovers/cancel', { id: S.sleep && S.sleep.id }).then(r => { if (r) { toast('Taken back. ' + ((S.sleep && S.sleep.name) || 'Your little') + ' stays at home.'); openNeighbours(); } }).catch(e => nbFail(e, 'Taking it back')),
    yes: d2 => nbAsk('POST', '/api/neighbours/accept', { username: d2.u }).then(r => { if (r) { toast('You and ' + d2.u + ' are neighbours now.'); openNeighbours(); } }).catch(e => nbFail(e, 'Saying yes')),
    remove: d2 => nbAsk('POST', '/api/neighbours/remove', { username: d2.u }).then(r => { if (r) openNeighbours(); }).catch(e => nbFail(e, 'Removing a neighbour'))
  });
  const f = document.getElementById('nb-form');
  if (f) f.addEventListener('submit', ev => { ev.preventDefault(); ev.stopPropagation(); const code = document.getElementById('nb-code').value; nbAsk('POST', '/api/neighbours', { code }).then(r => { if (r) { toast('Asked. When they say yes, they appear under your neighbours.', 3600); openNeighbours(); } }).catch(e => nbFail(e, 'Adding a neighbour')); });
}
/* A new code, for when the old one went further than it should: it stops working at once, and neighbours stay. */
function openNewCode(code) {
  openSheet('<h2>A new code</h2><p>Your code ' + esc(code) + ' will stop working at once. Nobody can ask to be your neighbour with it any more.</p><p class="dim">Your neighbours stay your neighbours. Anyone you still want to ask you needs the new code.</p><div class="btns"><button class="btn" data-do="back">Keep this code</button><button class="btn main" data-do="go">Get a new code</button></div>', {
    back: openNeighbours,
    go: () => nbAsk('POST', '/api/neighbours/code').then(r => { if (r) { toast('Your new code is ' + r.code + '. The old one no longer works.', 4200); openNeighbours(); } }).catch(e => nbFail(e, 'A new code'))
  });
}
/* Giving the code: the phone's own share sheet where there is one (messages, WhatsApp, email and so on), and a plain
   copy everywhere. Both run straight from the tap, because the share sheet and the clipboard need one. */
function nbInvite(code) { return 'Be my Glimmerkin neighbour. My code is ' + code + '. Play at ' + location.origin + '/play, open the journal, press Neighbours and type it in.'; }
function nbShare(code) {
  let p; try { p = navigator.share({ title: 'My Glimmerkin neighbour code', text: nbInvite(code) }); } catch (e) { nbCopy(code); return; }
  p.catch(e => { if (!e || e.name !== 'AbortError') nbCopy(code); });
}
function nbCopy(code) {
  const byHand = () => { let ok = false; const t = document.createElement('textarea'); t.value = code; t.readOnly = true; t.setAttribute('aria-hidden', 'true'); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;user-select:text;-webkit-user-select:text';
    document.body.appendChild(t); try { t.focus(); t.select(); t.setSelectionRange(0, code.length); ok = document.execCommand('copy'); } catch (e) { } t.remove(); return ok; };
  const said = ok => toast(ok ? 'Copied ' + code + '. Paste it into a message to your neighbour.' : 'Could not copy. Press and hold the code to select it, then copy it.', 3600);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => said(true), () => said(byHand()));
  else said(byHand());
}
/* Visiting: their nest as a picture, drawn now from what the server sends. */
async function nbVisit(u) {
  let r; try { r = await nbAsk('GET', '/api/neighbours/nest?username=' + encodeURIComponent(u)); } catch (e) { nbFail(e, 'Visiting'); return; } if (!r) return;
  const n = r.nest, d = new Date(), ls = n.littles.filter(l => l.kind && KINDS[l.kind] && l.seed);
  NB.pic = { at: Date.now(), h: d.getHours() + d.getMinutes() / 60, s: seasonNow(), z: !!n.pet.asleep, pet: Object.assign({ diet: {}, marks: [] }, n.pet, { diet: n.pet.diet || {}, marks: n.pet.marks || [] }),
    ls: ls.map(l => Object.assign({ kind: l.kind, seed: l.seed, name: l.name || '' }, l.kind2 && KINDS[l.kind2] ? { kind2: l.kind2 } : {}, littleLevel(l.xp || 0) >= GROWN_AT ? { grown: 1 } : {}, l.mark ? { mark: l.mark } : {}, l.rare ? { rare: l.rare } : {}, l.path ? { path: l.path } : {})) };
  const me = S.pet; NB.pic.el = Object.assign({ name: me.name, seed: me.seed, xp: me.xp, diet: me.diet, marks: me.marks, form: me.form }, me.hue0 !== undefined ? { hue0: me.hue0 } : {}, me.wear ? { wear: Object.assign({}, me.wear) } : {});   // yours comes along
  S.j.visits = (S.j.visits || 0) + 1; save();
  NB.visit = { u, n }; visitSheet();
}
function visitSheet() {
  const { u, n } = NB.visit, who = NB.pic.ls.map(l => l.name).filter(Boolean), me = (NB.data && NB.data.neighbours.find(x => x.username === u)) || {};
  const pick = k => '<button class="pick" data-do="mark" data-k="' + k + '"' + (me.marked ? ' disabled' : '') + ' style="' + (me.marked === k ? 'outline:3px solid #ffcf6b;outline-offset:-3px;opacity:1' : '') + '"><canvas data-ic="mark:' + k + '" data-size="40"></canvas>' + NBMARKS[k].name + '</button>';
  openSheet('<h2>' + esc(n.pet.name) + '\'s nest</h2><canvas data-ic="npic" data-size="210" data-w="300" style="border-radius:14px;max-width:100%"></canvas><p class="dim">' + esc(u) + '\'s Glimmerkin' + (n.gen > 1 ? ', of the ' + esc(genName(n.gen).toLowerCase()) : '') + (who.length ? ', at home with ' + esc(who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]) : '') + '. ' + n.quests + (n.quests === 1 ? ' quest' : ' quests') + ' finished. ' + esc(S.pet.name) + ' came along with you.</p>' + (typeof me.hearts === 'number' ? '<p class="dim" style="margin-top:-4px">' + nbHeartsLine(me).replace(/^<small>|<\/small>$/g, '') + '</p>' : '') +
    '<h3>Leave something by the door</h3><div class="party">' + Object.keys(NBMARKS).map(pick).join('') + '</div><p class="dim">' + (me.marked ? 'You left ' + esc(NBMARKS[me.marked].name.toLowerCase()) + ' today. Leave another tomorrow.' : 'One a day. ' + esc(u) + ' finds it next time they play.') + '</p>' +
    '<div class="btns"><button class="btn" data-do="back">Back</button>' + (me.gifted ? '<button' + lockedAttrs(nbGiftedWhy(u)) + ' data-do="gift">Gift sent today</button>' : '<button class="btn main" data-do="gift">Send a gift</button>') + '</div>', {
    back: openNeighbours, gift: () => openGiftPick(u),
    mark: x => { if (me.marked) return; nbAsk('POST', '/api/marks', { to: u, kind: x.k }).then(r => { if (!r) return; S.j.marks = (S.j.marks || 0) + 1; save(); sfx('tinkle'); toast(S.pet.name + ' leaves ' + NBMARKS[x.k].name.toLowerCase() + ' for ' + n.pet.name + '.', 3000); visitSheet(); }).catch(e => nbFail(e, 'Leaving something')); }
  });
}
/* ---------- neighbour hearts ---------- */
/* Hearts grow from days on which either of a pair did anything for the other: a visit, a mark, a gift, a thank-you, a
   fair place or a sleepover. The server counts them (1, 3, 10 and 25 days); sleepovers open at two hearts, and at four
   both players are given the neighbour's neckerchief. `nbh` keeps the hearts last told for each neighbour, so going up
   a level is told once. */
const NBHEARTS = ['Just met', 'New neighbours', 'Good neighbours', 'Great neighbours', 'Best neighbours'];
const NBHEARTS_DAYS = [1, 3, 10, 25], NBHEARTS_SLEEP = 2;
const nbCloseEnough = n => typeof n.hearts !== 'number' || n.hearts >= NBHEARTS_SLEEP;   // a server from before hearts asks nothing
function nbHeartsLine(n) {
  if (typeof n.hearts !== 'number') return '';
  const h = Math.max(0, Math.min(4, n.hearts)), next = NBHEARTS_DAYS[h], more = next ? next - (n.days || 0) : 0;
  return '<small><span style="color:#ff8fb3;letter-spacing:1px" aria-label="' + h + ' of 4 hearts">' + '♥'.repeat(h) + '<span style="opacity:.35">' + '♥'.repeat(4 - h) + '</span></span> ' + NBHEARTS[h] +
    (next && more > 0 ? ' · ' + more + (more === 1 ? ' more day' : ' more days') + ' to ' + NBHEARTS[h + 1].toLowerCase() : '') + '</small>';
}
/* What a tap on a shut button says. */
function nbSleepWhy(n) {
  const more = NBHEARTS_DAYS[NBHEARTS_SLEEP - 1] - (n.days || 0);
  return 'Sleepovers open at ' + NBHEARTS_SLEEP + ' hearts.' + (more > 0 ? ' ' + more + (more === 1 ? ' more day' : ' more days') + ' of visits or gifts with ' + n.username + ' gets you there.' : '');
}
const nbGiftedWhy = u => 'You sent ' + u + ' a gift today. Send another tomorrow.';
/* After each answer from the server: tell a new level once, and give the neckerchief at four. */
function nbHeartsSync(d) {
  if (!d || !Array.isArray(d.neighbours)) return;
  S.nbh = S.nbh && typeof S.nbh === 'object' ? S.nbh : {};
  let changed = false; const told = [];
  for (const n of d.neighbours) {
    if (!n.mutual || typeof n.hearts !== 'number') continue;
    const was = S.nbh[n.username];
    if (was === n.hearts) continue;
    S.nbh[n.username] = n.hearts; changed = true;
    if (was !== undefined && n.hearts > was && n.hearts >= 2) told.push('You and ' + n.username + ' are ' + NBHEARTS[n.hearts].toLowerCase() + ' now.' + (n.hearts === NBHEARTS_SLEEP ? ' A little can go for a sleepover.' : ''));
    if (n.hearts >= 4 && !S.wardrobe.includes('kerchief')) { giveThing('wear:kerchief'); told.push('A neighbour\'s neckerchief is in the wardrobe, to match ' + n.username + '\'s.'); }
  }
  if (!changed) return;
  save(); if (told.length) { sfx('tinkle'); toast(told.join(' '), 5200); }
}

/* ---------- gifts worth sending ---------- */
/* A gift is a berry, a seed for the garden, a spare tool or charm (one of each is always kept), or a copy of a picture
   from the journal. What a neighbour's requests board asks for today is marked, and a gift that matches one of the
   receiver's open requests fills it outright when opened, favours and all. */
const NBGIFT_TABS = [['berry', 'Berries'], ['seed', 'Seeds'], ['spare', 'Spares'], ['pic', 'Pictures']];
const nbA = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
function nbGiftName(item) {
  if (KINDS[item]) return nbBerry(item);
  const [k, a] = item.split(':');
  if (k === 'seed') return nbA((FLOWERS[a] || FLOWERS.bloom).name + ' seed');
  if (k === 'tool' && TOOLS[a]) return nbA(TOOLS[a].name.toLowerCase());
  if (k === 'charm' && CHARMS[a]) return nbA(CHARMS[a].name.toLowerCase());
  return item === 'pic' ? 'a picture' : 'a gift';
}
function nbGiftIcon(item) {
  if (KINDS[item]) return 'berry:' + item;
  const [k, a] = item.split(':');
  if (k === 'seed' && FLOWERS[a]) return 'flower:' + a;
  if ((k === 'tool' && TOOLS[a]) || (k === 'charm' && CHARMS[a])) return 'thing:' + item;
  return 'present';
}
/* What the player has to give, by tab. */
function nbGiftStock(tab) {
  if (tab === 'berry') return Object.keys(KINDS).filter(k => (S.pantry[k] || 0) > 0).map(k => ({ item: k, n: S.pantry[k] }));
  if (tab === 'seed') { const sd = unlocked('garden') ? ensureGarden().seeds : {}; return Object.keys(FLOWERS).filter(e => (sd[e] || 0) > 0).map(e => ({ item: 'seed:' + e, n: sd[e] })); }
  if (tab === 'spare') return spares().map(x => ({ item: x.id, n: x.n }));
  return S.pics.map((p, i) => ({ item: 'pic', i })).reverse();
}
/* Today's open requests that a neighbour could fill, as gift items. */
function nbWants() {
  const R = S.req, o = [];   // only a board already pinned up today: checking never rolls one
  if (!unlocked('requests') || !R || R.day !== localDay() || !Array.isArray(R.list)) return [];
  R.list.forEach((q, i) => { if (R.done[i]) return; const w = q.k === 'berry' ? q.el : q.k === 'seeds' ? 'seed:' + q.el : q.k === 'tool' ? 'tool:' + q.t : q.k === 'charm' ? 'charm:' + q.t : null; if (w && !o.includes(w)) o.push(w); });
  return o;
}
function nbPostWants() {
  if (!nbCan()) return; const w = nbWants(), key = localDay() + ':' + w.join(',');
  if (NB.wants === key) return; NB.wants = key; ask('POST', '/api/neighbours/wants', { wants: w }).then(r => { if (!r.ok) NB.wants = null; }).catch(() => { NB.wants = null; });   // quietly: nothing to tell the player
}
function openGiftPick(u, tab) {
  const n = (NB.data && NB.data.neighbours.find(x => x.username === u)) || {}, wants = Array.isArray(n.wants) ? n.wants : [];
  tab = tab || 'berry';
  const stock = nbGiftStock(tab), helps = it => wants.includes(it);
  const tabs = '<div class="btns" style="margin:0 0 10px">' + NBGIFT_TABS.map(([t, nm]) => '<button class="btn' + (t === tab ? ' main' : '') + '" data-do="tab" data-t="' + t + '">' + nm + '</button>').join('') + '</div>';
  const pick = x => x.item === 'pic'
    ? '<button class="pick" data-do="send" data-k="pic" data-i="' + x.i + '"><canvas data-ic="pic:' + x.i + '" data-size="48" data-w="64"></canvas>' + esc(picDate(S.pics[x.i])) + '</button>'
    : '<button class="pick" data-do="send" data-k="' + x.item + '"' + (helps(x.item) ? ' style="outline:3px solid #ffcf6b;outline-offset:-3px"' : '') + '><canvas data-ic="' + nbGiftIcon(x.item) + '" data-size="40"></canvas>' + esc(nbGiftName(x.item).replace(/^an? /, '')) + ' ×' + x.n + (helps(x.item) ? '<br><small>Helps their board</small>' : '') + '</button>';
  const none = { berry: 'Your pantry has no berries to give. Quests bring them home.', seed: unlocked('garden') ? 'You have no seeds to give. Flowers in the garden drop them.' : 'Seeds come once the garden opens.', spare: 'You have no spares. A spare is a tool or charm beyond one of each, and you always keep one.', pic: 'Your journal has no pictures. Take one at the nest, and you can send a copy.' }[tab];
  const asked = wants.length ? '<p class="dim">' + esc(u) + '\'s requests board asks for ' + esc(wants.map(nbGiftName).join(', ').replace(/, ([^,]*)$/, ' and $1')) + ' today. A gift like that fills the request.</p>' : '';
  openSheet('<h2>A gift for ' + esc(u) + '</h2><p class="dim">One gift a day. ' + (tab === 'pic' ? 'They get a copy, and you keep yours.' : 'It leaves your things and waits for them at their nest.') + '</p>' + asked + tabs +
    (stock.length ? '<div class="party">' + stock.map(pick).join('') + '</div>' : '<p>' + none + '</p>') + '<div class="btns"><button class="btn" data-do="back">Back</button></div>', {
    back: openNeighbours, tab: d => openGiftPick(u, d.t),
    send: d => nbSendGift(u, d.k, d.i === undefined ? -1 : +d.i)
  });
}
/* Is it still there to give, and take it away once it has gone. A picture is only copied. */
function nbGiftHave(item) {
  if (KINDS[item]) return (S.pantry[item] || 0) > 0;
  const [k, a] = item.split(':');
  if (k === 'seed') return unlocked('garden') && (ensureGarden().seeds[a] || 0) > 0;
  if (k === 'tool') return (S.tools[a] || 0) > 1;
  if (k === 'charm') return (S.charms[a] || 0) > 1;
  return false;
}
function nbGiftTake(item) {
  if (KINDS[item]) { S.pantry[item]--; return; }
  const [k, a] = item.split(':');
  if (k === 'seed') ensureGarden().seeds[a]--; else if (k === 'tool') S.tools[a]--; else if (k === 'charm') S.charms[a]--;
}
function nbSendGift(u, item, i) {
  const pic = item === 'pic' ? S.pics[i] : null;
  if (item === 'pic' ? !pic : !nbGiftHave(item)) return;
  const body = { to: u, item };
  if (pic) body.data = { at: pic.at, h: pic.h, s: pic.s, z: !!pic.z, pet: pic.pet, ls: pic.ls.slice(0, 8) };
  nbAsk('POST', '/api/gifts', body).then(r => {
    if (!r) return; if (!pic) nbGiftTake(item); S.j.sent = (S.j.sent || 0) + 1; save(); updateHud(); sfx('tinkle');
    toast('You sent ' + nbGiftName(item) + ' to ' + u + '.', 3200); openNeighbours();
  }).catch(e => nbFail(e, 'Sending a gift'));
}
/* An open request of today's that this gift fills, if any. */
function nbFills(item) {
  if (!unlocked('requests')) return -1;
  const R = todaysRequests(), [k, a] = item.split(':');   // opening is a tap, so the day's board can be pinned up now
  return R.list.findIndex((q, i) => !R.done[i] && (KINDS[item] ? q.k === 'berry' && q.el === item : k === 'seed' ? q.k === 'seeds' && q.el === a : (k === 'tool' || k === 'charm') && q.k === k && q.t === a));
}
/* Opening one gift: it fills a request it matches, or goes where such things go. Returns the line to tell. */
function nbOpenGift(g) {
  const item = String(g.item || ''), from = g.from;
  if (item === 'pic') {
    const p = g.data; if (!p || !p.pet || !Array.isArray(p.ls)) return null;
    S.pics.push(Object.assign({}, p, { from })); if (S.pics.length > PICS_MAX) S.pics.shift();
    return from + ' sent a picture of ' + p.pet.name + '. It is in the journal.';
  }
  const [k, a] = item.split(':');
  if (!(KINDS[item] || (k === 'seed' && FLOWERS[a]) || (k === 'tool' && TOOLS[a]) || (k === 'charm' && CHARMS[a]))) return null;
  const f = nbFills(item);
  if (f >= 0) {
    const R = S.req, q = R.list[f]; R.done[f] = true; S.favours += q.fav; S.j.requests = (S.j.requests || 0) + 1; S.j.filled = (S.j.filled || 0) + 1;
    return from + '\'s ' + nbGiftName(item).replace(/^an? /, '').toLowerCase() + ' was just what ' + q.who + ' asked for. ' + (q.fav > 1 ? q.fav + ' favours' : 'A favour') + ' for you.';
  }
  if (KINDS[item]) S.pantry[item] = (S.pantry[item] || 0) + 1;
  else if (k === 'seed') ensureGarden().seeds[a] = (ensureGarden().seeds[a] || 0) + 1;
  else giveThing(item);
  return from + ' sent ' + nbGiftName(item) + (KINDS[item] ? ', now in your pantry.' : k === 'seed' ? ', now with your seeds.' : '.');
}
/* Gifts waiting: opening them all at once. */
function openGifts() {
  const d = NB.data; if (!d || !d.gifts.length) return;
  openSheet('<h2>Gifts from your neighbours</h2><div class="loot">' + d.gifts.map(g => '<span><canvas data-ic="' + nbGiftIcon(String(g.item || '')) + '" data-size="26"></canvas>' + esc(g.from) + '</span>').join('') + '</div><div class="btns"><button class="btn main" data-do="open">Open ' + (d.gifts.length > 1 ? 'them' : 'it') + '</button></div>', {
    open: () => nbAsk('POST', '/api/gifts/open').then(r => {
      if (!r) return; const lines = r.gifts.map(nbOpenGift).filter(Boolean);
      S.j.got = (S.j.got || 0) + lines.length; if (NB.data) NB.data.gifts = [];
      save(); updateHud(); sfx('tinkle'); closeSheet(); nbPostWants();
      toast(lines.length ? lines.join(' ') : 'Nothing was waiting after all.', 6000);
    }).catch(e => nbFail(e, 'Opening gifts'))
  });
}

/* ---------- neighbours out and about ---------- */
/* Neighbours whose Glimmerkin can be drawn: neighbours both ways, with a nest saved. */
const nbAbout = () => NB.data && nbCan() ? NB.data.neighbours.map((n, i) => Object.assign({ i }, n)).filter(n => n.mutual && n.pet && n.pet.seed) : [];
/* The Saturday fair (4.4.24): in a best-dressed weekend, up to three neighbours' Glimmerkins are entered as they are
   dressed now, in place of villagers. */
function nbFairEntrants() { return nbAbout().sort((a, b) => a.username < b.username ? -1 : 1).slice(0, FAIR_RIVALS).map(n => ({ name: n.pet.name || n.username, score: dressScore(n.pet), nb: n.username, i: n.i })); }
/* Each neighbour entered hears the place their Glimmerkin came, in While you were away. */
function nbFairTell(riv, mine) {
  const all = riv.map(r => r.score).concat([mine]);
  for (const r of riv) if (r.nb) nbAsk('POST', '/api/marks', { to: r.nb, kind: 'fair', item: String(1 + all.filter(x => x > r.score).length) }).catch(() => { });
}
/* Dropping by: now and then one neighbour's Glimmerkin comes over to the nest and stays for the two hours, sitting on
   the left of the isle (the elder sits on the right). Rolled from the two hours and the nest, so it stays put. */
const DROP = { CHANCE: 0.4, SPAN: 7200000 };
function nbDropper() {
  const list = nbAbout(); if (!list.length || S.pet.asleep) return null;
  const r = RNG((Math.floor(Date.now() / DROP.SPAN) * 2654435761 ^ (S.pet.seed | 0)) >>> 0);
  return r.f() < DROP.CHANCE ? list.sort((a, b) => a.username < b.username ? -1 : 1)[r.int(0, list.length - 1)] : null;
}
function nbDropEnt(c, H, dt) {
  const n = nbDropper(); if (!n) { H.nbv = null; return null; }
  const want = { x: Math.max(H.cx - H.rx * 0.74, H.petS * 0.4), y: H.gy - H.baseS * 0.62 };
  const V = H.nbv && H.nbv.u === n.username ? H.nbv : (H.nbv = { u: n.username, look: petLook(Object.assign({ diet: {}, marks: [] }, n.pet)), x: want.x, y: want.y, hop: 0, hopV: 0, t: rnd(2, 5) });
  V.s = H.petS * 0.62; V.x = want.x; V.y = want.y; V.t -= dt; V.hopV -= 900 * dt; V.hop = Math.max(0, V.hop + V.hopV * dt);
  if (V.t <= 0) { V.t = rnd(3, 7); V.hopV = 220; }
  return { y: V.y, draw: () => {
    glow(c, V.x, V.y - V.s * 0.4, V.s * 0.9, 300, 70, 80, 0.16);
    c.fillStyle = 'rgba(30,60,50,.35)'; c.beginPath(); c.ellipse(V.x, V.y + 2, V.s * 0.34, V.s * 0.08, 0, 0, TAU); c.fill();
    drawCreature(c, V.look, V.x, V.y, V.s, T + 7, { lift: V.hop, mood: 'happy', look: { x: 0.6, y: 0.1 }, noShadow: true });
  } };
}
function nbDropAt(H, pt) { const V = H.nbv; return V && Math.abs(pt.x - V.x) < V.s * 0.45 && pt.y > V.y - V.s * 1.05 && pt.y < V.y + V.s * 0.15; }
function openDropBy() {
  const V = home.nbv, n = V && NB.data && NB.data.neighbours.find(x => x.username === V.u); if (!n) return;
  sfx('chirp'); const i = NB.data.neighbours.indexOf(n);
  openSheet('<h2>' + esc(n.pet.name) + ' has come over</h2><div class="card"><canvas data-ic="nbpet:n' + i + '" data-size="64"></canvas><div class="tx"><strong>From ' + esc(n.username) + '\'s nest</strong><small>It plays with ' + esc(S.pet.name) + ' for a while, then goes home.</small></div></div>' +
    '<div class="btns">' + (n.marked ? '<button' + lockedAttrs('You left something for ' + n.username + ' today. Leave another tomorrow.') + ' data-do="wave">Left something today</button>' : '<button class="btn" data-do="wave">Leave a wave</button>') + '<button class="btn main" data-do="visit">Visit back</button></div>', {
    visit: () => nbVisit(n.username),
    wave: () => nbAsk('POST', '/api/marks', { to: n.username, kind: 'wave' }).then(r => { if (r) { S.j.marks = (S.j.marks || 0) + 1; save(); sfx('tinkle'); toast(S.pet.name + ' waves to ' + n.username + '.', 2600); closeSheet(); } }).catch(e => nbFail(e, 'Waving'))
  });
}

/* ---------- sleepovers ---------- */
/* One little at a time can stay a night with a neighbour. Asked from the Neighbours sheet; it stays at home until the
   neighbour says yes, then leaves the nest (kept in S.sleep, like a little on an adventure) until 8 the next morning
   in this player's time. Coming home brings a picture of it with the neighbour's Glimmerkin and the friend it made
   there, which the little remembers (l.met). The neighbour sees it in their nest as a guest that needs nothing.
   Removing each other sends it home at once. The server keeps the sleepover (server/src/routes/neighbours.ts). */
const MET_MAX = 6;
function nbLittleLook(q) {
  const L = lookFor(q.kind, q.seed, q.kind2 && KINDS[q.kind2] ? q.kind2 : undefined), grown = littleLevel(q.xp || 0) >= GROWN_AT;
  if (grown) L.grown = true; if (q.mark) L.marks = [q.mark]; if (q.rare) rareLook(L, q.kind, q.rare); if (q.path && grown) L.path = q.path; return L;
}
/* 'g0' a guest staying here, 'a0' an ask to have one to stay, 'm' this player's own little away. */
function nbLittleRef(ref) {
  const d = NB.data, i = +String(ref).slice(1), q = !d ? null : ref[0] === 'g' ? (d.guests[i] || {}).little : ref[0] === 'a' ? (d.sleepAsks[i] || {}).little : ref === 'm' && S.sleep ? S.sleep.l || petById(S.sleep.lid) : null;
  return q && q.kind && KINDS[q.kind] && q.seed ? q : null;
}
const nbBy = back => { const d = new Date(back), h = d.getHours(); return (d.toDateString() === new Date().toDateString() ? 'today' : 'tomorrow') + ' at ' + (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); };
function nbSleepSection(d) {
  let out = '';
  if (S.sleep) { const n = S.sleep.name, w = S.sleep.to;
    out += '<h3>Sleepover</h3><div class="card"><canvas data-ic="nblit:m" data-size="44"></canvas><span class="tx"><strong>' + esc(n) + (S.sleep.state === 'away' ? ' is staying with ' + esc(w) : ' is waiting for ' + esc(w) + '\'s yes') + '</strong><small>' + (S.sleep.state === 'away' ? 'Home ' + nbBy(S.sleep.back) + '.' : 'It stays at home until they say yes. ' + esc(w) + ' sees your ask when they open the game, and under Neighbours in their journal. An ask lasts a day.') + '</small></span></div>' +
      (S.sleep.state === 'away' ? '' : '<div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="sback">Take it back</button></div>'); }
  if (d.sleepAsks.length) out += '<h3>Asking to stay the night</h3><div class="list">' + d.sleepAsks.map(a => nbSleepAskRow(a)).join('') + '</div>';
  if (d.guests.length) out += '<h3>Staying the night</h3>' + d.guests.map((g, i) => '<div class="card"><canvas data-ic="nblit:g' + i + '" data-size="44"></canvas><span class="tx"><strong>' + esc(g.little.name || 'A little') + '</strong><small>from ' + esc(g.from) + '\'s nest, home ' + nbBy(g.back) + '</small></span></div>').join('');
  return out;
}
function nbSleepAskRow(a) {
  const i = NB.data.sleepAsks.indexOf(a);
  return '<div class="card"><canvas data-ic="nblit:a' + i + '" data-size="44"></canvas><span class="tx"><strong>' + esc(a.from) + ' asks if ' + esc(a.little.name || 'their little') + ' can stay the night</strong><small>It plays with your littles and goes home in the morning. It needs nothing from you.</small></span></div>' +
    '<div class="btns" style="margin:8px 0 14px"><button class="btn main" data-do="syes" data-i="' + i + '">Say yes</button><button class="btn" data-do="sno" data-i="' + i + '">No thanks</button></div>';
}
function nbSleepAnswer(i, yes, then) {
  const a = NB.data && NB.data.sleepAsks[+i]; if (!a) return;
  nbAsk('POST', yes ? '/api/sleepovers/accept' : '/api/sleepovers/cancel', { id: a.id }).then(r => { if (!r) return; if (yes) { sfx('tinkle'); toast((a.little.name || 'The little') + ' is staying the night. It is in your nest.', 3200); } then(); }).catch(e => nbFail(e, 'Answering'));
}
/* Choosing who goes. */
function openSleepPick(u) {
  const n = NB.data && NB.data.neighbours.find(x => x.username === u); if (!n || S.sleep) return;
  const ls = S.littles.filter(l => l.kind && KINDS[l.kind]);
  openSheet('<h2>A sleepover at ' + esc(n.creature || u) + '\'s</h2><p class="dim">One little can stay a night with a neighbour. It goes once ' + esc(u) + ' says yes, comes home the next morning with a picture, and may make a friend there.</p>' +
    (ls.length > 1 ? '<div class="party">' + ls.map(l => '<button class="pick" data-do="go" data-id="' + l.id + '"><canvas data-ic="little:' + l.id + '" data-size="48"></canvas>' + esc(l.name) + '</button>').join('') + '</div><p class="dim">While it is away it cannot go on quests.</p>' : '<p>Your nest needs at least two littles, so one stays at home.</p>') +
    '<div class="btns"><button class="btn" data-do="back">Not now</button></div>', {
    back: openNeighbours,
    go: x => { const l = petById(x.id) || petById(+x.id); if (!l || S.sleep) return;
      const little = Object.assign({ name: l.name, kind: l.kind, seed: l.seed, xp: Math.round(l.xp || 0) }, l.kind2 ? { kind2: l.kind2 } : {}, l.rare ? { rare: l.rare } : {}, pathOf(l) ? { path: pathOf(l) } : {}, l.mark ? { mark: l.mark } : {});
      nbAsk('POST', '/api/sleepovers', { to: u, little, tz: new Date().getTimezoneOffset() }).then(r => { if (!r || !r.sleep) return; S.sleep = { id: r.sleep.id, to: u, lid: l.id, name: l.name, state: 'asked' }; save(); sfx('pick'); toast('Asked. ' + l.name + ' goes once ' + u + ' says yes.', 3600); openNeighbours(); }).catch(e => nbFail(e, 'Asking'));
    }
  });
}
/* Keeps the save in step with the server: the little leaves once the yes comes, stays if the ask went, and comes home
   in the morning, or at once if the sleepover ended early. */
function nbSleepSync(d) {
  const z = S.sleep, srv = d.sleep; if (!z) return;
  if (z.state === 'asked') {
    if (srv && srv.id === z.id && srv.state === 'staying') {
      const l = petById(z.lid); if (!l) { S.sleep = null; save(); return; }
      S.littles.splice(S.littles.indexOf(l), 1); S.party = S.party.filter(x => x !== l.id); partyLittles(); if (S.lwish && S.lwish.id === l.id) S.lwish = null; if (S.offer && S.offer.id === l.id) S.offer = null; if (S.gask && S.gask.id === l.id) S.gask = null;
      S.sleep = { id: z.id, to: z.to, name: z.name, l, state: 'away', back: srv.back }; S.j.sleeps = (S.j.sleeps || 0) + 1; save(); if (scene === 'home') rebuildHome(); updateHud();
      toast(z.name + ' has gone to stay at ' + z.to + '\'s nest. Home ' + nbBy(srv.back) + '.', 4200);
    } else if (!srv || srv.id !== z.id) { S.sleep = null; save(); toast(z.to + ' can\'t have ' + z.name + ' to stay just now. It is at home.', 4200); }
    return;
  }
  if (!srv || srv.id !== z.id) { nbSleepBack(null); return; }   // ended early: home at once, with no picture
  if (Date.now() >= z.back && !NB.fetching) { NB.fetching = true; ask('POST', '/api/sleepovers/home').then(r => { NB.fetching = false; if (r.ok) nbSleepBack(r.data); }).catch(() => { NB.fetching = false; }); }
}
function nbSleepBack(got) {
  const z = S.sleep; if (!z || !z.l) { S.sleep = null; return; } const l = z.l; S.sleep = null;
  if (nestRoom() > 0 || burrowRoom() <= 0) S.littles.push(l); else S.burrow.littles.push(l);
  NB.home = { name: l.name, id: l.id, to: z.to };
  if (got && got.pet) {
    const f = got.friend && got.friend.kind && KINDS[got.friend.kind] ? got.friend : null, d = new Date();
    const mine = Object.assign({ kind: l.kind, seed: l.seed, name: l.name }, l.kind2 ? { kind2: l.kind2 } : {}, littleLevel(l.xp || 0) >= GROWN_AT ? { grown: 1, path: pathOf(l) } : {}, l.mark ? { mark: l.mark } : {}, l.rare ? { rare: l.rare } : {});
    const them = f ? Object.assign({ kind: f.kind, seed: f.seed, name: f.name || '' }, f.kind2 && KINDS[f.kind2] ? { kind2: f.kind2 } : {}, littleLevel(f.xp || 0) >= GROWN_AT ? { grown: 1, path: f.path } : {}, f.mark ? { mark: f.mark } : {}, f.rare ? { rare: f.rare } : {}) : null;
    const pic = { at: Date.now(), h: 8.5, s: seasonNow(), z: false, pet: Object.assign({ diet: {}, marks: [] }, got.pet), ls: them ? [mine, them] : [mine] };
    S.pics.push(pic); if (S.pics.length > PICS_MAX) S.pics.shift();
    if (them) { l.met = (l.met || []).filter(m => !(m.name === them.name && m.from === got.host)); l.met.unshift({ name: them.name, kind: them.kind, from: got.host }); l.met = l.met.slice(0, MET_MAX); }
    NB.home = { name: l.name, id: l.id, to: got.host, pic, friend: them };
  }
  save(); if (scene === 'home') rebuildHome(); updateHud();
  if (scene === 'home' && ui.sheet.hidden) openSleepHome();
}
function openSleepHome() {
  const h = NB.home; if (!h) return; NB.home = null; sfx('tinkle');
  if (!h.pic) { openSheet('<h2>' + esc(h.name) + ' is home</h2><p>' + esc(h.name) + ' has come home from ' + esc(h.to) + '\'s nest early, because you are not neighbours any more.</p><div class="btns"><button class="btn main" data-do="ok">Welcome home</button></div>', { ok: closeSheet }); return; }
  const i = S.pics.indexOf(h.pic), keep = () => keepPicture((c, w, hh) => drawPic(c, h.pic, w, hh), 300, 210, h.name, h.pic.at);
  openSheet('<h2>' + esc(h.name) + ' is home</h2><canvas data-ic="pic:' + i + '" data-size="200" data-w="300" style="border-radius:14px;max-width:100%"></canvas><p class="dim">' + esc(h.name) + ' stayed the night with ' + esc(h.pic.pet.name || 'their Glimmerkin') + ' at ' + esc(h.to) + '\'s nest, and brought home a picture. It is in the journal.</p>' +
    (h.friend ? '<div class="card"><canvas data-ic="heart:1" data-size="40"></canvas><span class="tx"><strong>' + esc(h.name) + ' and ' + esc(h.friend.name) + ' got to know each other</strong><small>' + esc(h.friend.name) + ' is ' + esc(h.to) + '\'s ' + esc(KINDS[h.friend.kind].label) + ' little.</small></span></div>' : '') +
    '<div class="btns">' + KEEP_BTN + '<button class="btn main" data-do="ok">Lovely</button></div>', { ok: closeSheet, keep });
}
/* On the little's own sheet: who it met on sleepovers. */
function nbMetSection(l) {
  if (!l.met || !l.met.length) return '';
  return '<h3>Friends next door</h3><p class="dim">' + l.met.map(m => esc(m.name) + ' at ' + esc(m.from) + '\'s').join(', ') + '.</p>';
}
/* Guests: a neighbour's little staying the night, on a cloud over the isle. */
function nbGuestEnts(c, H, ents) {
  H.guests = []; const d = NB.data; if (!d || !nbCan() || !d.guests.length) return;
  d.guests.slice(0, 2).forEach((g, i) => {
    const q = nbLittleRef('g' + i); if (!q) return;
    const s = H.baseS * 0.34, x = H.cx - H.rx * (0.3 - i * 0.6), y = H.gy - H.baseS * 1.22 + i * 6, L = H['gl' + i] && H['gl' + i].seed === q.seed ? H['gl' + i].L : (H['gl' + i] = { seed: q.seed, L: nbLittleLook(q) }).L;
    H.guests.push({ x, y, s, i });
    ents.push({ y: H.gy - 999 + i, draw: () => {
      const bob = Math.sin(T * 1.1 + i) * 3, w = s * 0.9;
      c.fillStyle = 'rgba(236,230,255,.85)'; for (const [dx, dy, r] of [[-0.5, 0.05, 0.34], [0.5, 0.05, 0.34], [0, -0.02, 0.44]]) { c.beginPath(); c.ellipse(x + dx * w, y + bob + dy * w, r * w, r * w * 0.5, 0, 0, TAU); c.fill(); }
      drawCreature(c, L, x, y + bob - w * 0.05, s, T + i * 2, { mood: S.pet.asleep ? 'sleep' : 'happy', look: { x: 0.5, y: 0.1 }, noShadow: true, glow: 0.2 });
    } });
  });
}
function nbGuestAt(H, pt) { for (const g of H.guests || []) if (Math.abs(pt.x - g.x) < g.s * 0.6 && pt.y > g.y - g.s * 1.1 && pt.y < g.y + g.s * 0.3) return g.i; return -1; }
function nbOpenGuest(i) {
  const g = NB.data && NB.data.guests[i]; if (!g) return; sfx('chirp');
  openSheet('<h2>' + esc(g.little.name || 'A little') + ' is staying the night</h2><div class="card"><canvas data-ic="nblit:g' + i + '" data-size="64"></canvas><div class="tx"><strong>From ' + esc(g.from) + '\'s nest</strong><small>It plays with your littles and sleeps here, then goes home ' + nbBy(g.back) + '. It needs nothing from you.</small></div></div><div class="btns"><button class="btn main" data-do="ok">Sleep well</button></div>', { ok: closeSheet });
}
