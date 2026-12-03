/* ===== Neighbours (4.4.29) ===== */
/* On the hosted site, a signed-in player has a neighbour code to share. Typing in someone's code asks to be their
   neighbour; once they say yes, each can visit the other's nest (a picture drawn from their save) and send one berry a
   day from the pantry. There is no chat and no free text. Everything goes through the server (server/src/routes/
   neighbours.ts); this file only shows it. A guest, or the game anywhere else, has no neighbours. */
const NB = { data: null, pic: null, told: false, at: 0, away: null };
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
async function nbAsk(method, path, body) {
  const r = await ask(method, path, body);
  if (!r.ok) { toast(r.data.message || 'That did not work. Try again in a moment.', 4200); return null; }
  if (r.data.code) NB.data = r.data;
  return r.data;
}
/* Once the account is ready, and again on coming back to the game after a while: say what neighbours left, the gifts
   waiting, and who asked. */
async function nbCheck() {
  if (!nbCan() || NB.told) return; NB.told = true; NB.at = Date.now();
  let d; try { d = await nbAsk('GET', '/api/neighbours'); } catch (e) { return; } if (!d) return;
  if ((d.news.length || d.gifts.length) && scene === 'home' && ui.sheet.hidden) nbOpenAway();
  else if (d.asks.length) toast(d.asks[0].username + (d.asks.length > 1 ? ' and others want' : ' wants') + ' to be neighbours. Open the journal, then Neighbours.', 5200);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && NB.told && Date.now() - NB.at > 15 * 60000) { NB.told = false; nbCheck(); } });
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
  openSheet('<h2>While you were away</h2><p class="dim">' + (list.length ? 'Your neighbours came by.' : 'Your neighbours sent gifts.') + '</p><div class="list">' + list.map(m => row(m, NB.away.indexOf(m))).join('') +
    (d.gifts.length ? '<button class="card" data-do="gifts"><canvas data-ic="present" data-size="44"></canvas><span class="tx"><strong>' + (d.gifts.length > 1 ? d.gifts.length + ' gifts wait' : 'A gift waits') + ' for you</strong><small>From ' + esc([...new Set(d.gifts.map(g => g.from))].join(', ')) + '. Tap to open.</small></span><span class="tag">Open</span></button>' : '') +
    '</div><div class="btns"><button class="btn main" data-do="ok">Lovely</button></div>', {
    ok: closeSheet, gifts: openGifts,
    wave: x => nbAsk('POST', '/api/marks', { to: x.u, kind: 'wave' }).then(r => { if (r) { sfx('tinkle'); toast(S.pet.name + ' waves to ' + x.u + '.', 2600); nbOpenAway(true); } }).catch(e => nbFail(e, 'Waving back'))
  });
}
function openNeighbours() {
  if (!nbCan()) { openSheet('<h2>Neighbours</h2><p>Neighbours visit each other\'s nests and send a berry a day. They need an account, so your Glimmerkin can be found.</p><p class="dim">' + (HOSTED ? 'Sign in or make an account from the home page, then come back here.' : 'Play on glimmerkin.flokr.io with an account to have neighbours.') + '</p><div class="btns"><button class="btn main" data-do="ok">Close</button></div>', { ok: closeSheet }); return; }
  if (!NB.data) { openSheet('<h2>Neighbours</h2><p class="dim">Fetching your neighbours…</p>', {}); nbAsk('GET', '/api/neighbours').then(d => { if (d) openNeighbours(); else closeSheet(); }).catch(e => { closeSheet(); nbFail(e, 'Neighbours'); }); return; }
  const d = NB.data, them = d.neighbours.filter(n => n.mutual), waiting = d.neighbours.filter(n => !n.mutual);
  const row = n => '<div class="card"><canvas data-ic="kin" data-size="44"></canvas><span class="tx"><strong>' + esc(n.creature || n.username) + '</strong><small>' + esc(n.username) + (n.form ? ' · ' + esc(n.form) : '') + '</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="visit" data-u="' + esc(n.username) + '">Visit</button><button class="btn" data-do="gift" data-u="' + esc(n.username) + '"' + (n.gifted ? ' disabled' : '') + '>' + (n.gifted ? 'Gift sent today' : 'Send a berry') + '</button><button class="btn" data-do="remove" data-u="' + esc(n.username) + '">Remove</button></div>';
  openSheet('<h2>Neighbours</h2><p class="dim">Give your code to someone you know. When they type it in and you say yes, you can visit each other\'s nests and send a berry a day.</p>' +
    '<h3>Your code</h3><p style="font:800 26px Nunito,system-ui,sans-serif;letter-spacing:2px;margin:4px 0 10px;user-select:text;-webkit-user-select:text" id="nb-mine">' + esc(d.code) + '</p>' +
    '<div class="btns" style="margin:0 0 6px">' + (navigator.share ? '<button class="btn main" data-do="share">Share my code</button>' : '') + '<button class="btn' + (navigator.share ? '' : ' main') + '" data-do="copy">Copy my code</button><button class="btn" data-do="newcode">New code</button></div>' +
    '<h3>Add a neighbour</h3><form class="field" id="nb-form"><input id="nb-code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="ABCD-2345" aria-label="Their code"><button class="btn main" style="flex:none;padding:0 18px" type="submit">Add</button></form>' +
    (d.news.length ? '<div class="list"><button class="card" data-do="away"><canvas data-ic="mark:heart" data-size="44"></canvas><span class="tx"><strong>' + (d.news.length > 1 ? d.news.length + ' things' : 'Something') + ' from your neighbours</strong><small>Tap to see who came by.</small></span></button></div>' : '') +
    (d.gifts.length ? '<div class="list"><button class="card" data-do="gifts"><canvas data-ic="present" data-size="44"></canvas><span class="tx"><strong>' + d.gifts.length + (d.gifts.length > 1 ? ' gifts wait' : ' gift waits') + ' for you</strong><small>Tap to open.</small></span></button></div>' : '') +
    (d.asks.length ? '<h3>Asking to be neighbours</h3>' + d.asks.map(a => '<div class="card"><span class="tx"><strong>' + esc(a.username) + '</strong><small>typed in your code</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn main" data-do="yes" data-u="' + esc(a.username) + '">Say yes</button><button class="btn" data-do="remove" data-u="' + esc(a.username) + '">No thanks</button></div>').join('') : '') +
    '<h3>Your neighbours · ' + them.length + '</h3>' + (them.length ? them.map(row).join('') : '<p class="dim">None yet.</p>') +
    (waiting.length ? '<h3>Waiting for a yes</h3>' + waiting.map(n => '<div class="card"><span class="tx"><strong>' + esc(n.username) + '</strong><small>has your ask</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="remove" data-u="' + esc(n.username) + '">Take it back</button></div>').join('') : '') +
    '<div class="btns"><button class="btn main" data-do="ok">Close</button></div>', {
    ok: closeSheet, gifts: openGifts, away: () => nbOpenAway(), share: () => nbShare(d.code), copy: () => nbCopy(d.code), newcode: () => openNewCode(d.code),
    visit: d2 => nbVisit(d2.u), gift: d2 => openGiftPick(d2.u),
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
  openSheet('<h2>' + esc(n.pet.name) + '\'s nest</h2><canvas data-ic="npic" data-size="210" data-w="300" style="border-radius:14px;max-width:100%"></canvas><p class="dim">' + esc(u) + '\'s Glimmerkin' + (n.gen > 1 ? ', of the ' + esc(genName(n.gen).toLowerCase()) : '') + (who.length ? ', at home with ' + esc(who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]) : '') + '. ' + n.quests + (n.quests === 1 ? ' quest' : ' quests') + ' finished. ' + esc(S.pet.name) + ' came along with you.</p>' +
    '<h3>Leave something by the door</h3><div class="party">' + Object.keys(NBMARKS).map(pick).join('') + '</div><p class="dim">' + (me.marked ? 'You left ' + esc(NBMARKS[me.marked].name.toLowerCase()) + ' today. Leave another tomorrow.' : 'One a day. ' + esc(u) + ' finds it next time they play.') + '</p>' +
    '<div class="btns"><button class="btn" data-do="back">Back</button><button class="btn main" data-do="gift"' + (me.gifted ? ' disabled' : '') + '>' + (me.gifted ? 'Gift sent today' : 'Send a berry') + '</button></div>', {
    back: openNeighbours, gift: () => openGiftPick(u),
    mark: x => { if (me.marked) return; nbAsk('POST', '/api/marks', { to: u, kind: x.k }).then(r => { if (!r) return; S.j.marks = (S.j.marks || 0) + 1; save(); sfx('tinkle'); toast(S.pet.name + ' leaves ' + NBMARKS[x.k].name.toLowerCase() + ' for ' + n.pet.name + '.', 3000); visitSheet(); }).catch(e => nbFail(e, 'Leaving something')); }
  });
}
/* Choosing a berry from the pantry to send. */
function openGiftPick(u) {
  const have = Object.keys(KINDS).filter(k => (S.pantry[k] || 0) > 0);
  openSheet('<h2>A berry for ' + esc(u) + '</h2><p class="dim">One a day. It leaves your pantry and waits for them at their nest.</p>' + (have.length ? '<div class="party">' + have.map(k => '<button class="pick" data-do="send" data-k="' + k + '"><canvas data-ic="berry:' + k + '" data-size="40"></canvas>' + esc(BERRY[k]) + ' ×' + S.pantry[k] + '</button>').join('') + '</div>' : '<p>Your pantry has no berries to give. Quests bring them home.</p>') + '<div class="btns"><button class="btn" data-do="back">Back</button></div>', {
    back: openNeighbours,
    send: d => { if (!(S.pantry[d.k] > 0)) return; nbAsk('POST', '/api/gifts', { to: u, item: d.k }).then(r => { if (!r) return; S.pantry[d.k]--; S.j.sent = (S.j.sent || 0) + 1; save(); updateHud(); sfx('tinkle'); toast('You sent ' + nbBerry(d.k) + ' to ' + u + '.', 3200); openNeighbours(); }).catch(e => nbFail(e, 'Sending a gift')); }
  });
}
/* Gifts waiting: opening them puts the berries in the pantry. */
function openGifts() {
  const d = NB.data; if (!d || !d.gifts.length) return;
  openSheet('<h2>Gifts from your neighbours</h2><div class="loot">' + d.gifts.map(g => '<span><canvas data-ic="berry:' + (KINDS[g.item] ? g.item : 'bloom') + '" data-size="26"></canvas>' + esc(g.from) + '</span>').join('') + '</div><div class="btns"><button class="btn main" data-do="open">Open ' + (d.gifts.length > 1 ? 'them' : 'it') + '</button></div>', {
    open: () => nbAsk('POST', '/api/gifts/open').then(r => {
      if (!r) return; const got = r.gifts.filter(g => KINDS[g.item]);
      got.forEach(g => { S.pantry[g.item] = (S.pantry[g.item] || 0) + 1; }); S.j.got = (S.j.got || 0) + got.length; if (NB.data) NB.data.gifts = [];
      save(); updateHud(); sfx('tinkle'); closeSheet();
      toast(got.length ? got.map(g => g.from + ' sent ' + nbBerry(g.item)).join('. ') + '. ' + (got.length > 1 ? 'They are' : 'It is') + ' in your pantry.' : 'Nothing was waiting after all.', 5200);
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
    '<div class="btns"><button class="btn" data-do="wave"' + (n.marked ? ' disabled' : '') + '>' + (n.marked ? 'Left something today' : 'Leave a wave') + '</button><button class="btn main" data-do="visit">Visit back</button></div>', {
    visit: () => nbVisit(n.username),
    wave: () => nbAsk('POST', '/api/marks', { to: n.username, kind: 'wave' }).then(r => { if (r) { S.j.marks = (S.j.marks || 0) + 1; save(); sfx('tinkle'); toast(S.pet.name + ' waves to ' + n.username + '.', 2600); closeSheet(); } }).catch(e => nbFail(e, 'Waving'))
  });
}
