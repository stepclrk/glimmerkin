/* ===== Neighbours (4.4.29) ===== */
/* On the hosted site, a signed-in player has a neighbour code to share. Typing in someone's code asks to be their
   neighbour; once they say yes, each can visit the other's nest (a picture drawn from their save) and send one berry a
   day from the pantry. There is no chat and no free text. Everything goes through the server (server/src/routes/
   neighbours.ts); this file only shows it. A guest, or the game anywhere else, has no neighbours. */
const NB = { data: null, pic: null, told: false };
const nbCan = () => HOSTED && cloudKind === 'server' && !!account && !account.mustChangePassword;
const nbBerry = el => (/^[AEIOU]/.test(BERRY[el]) ? 'an ' : 'a ') + BERRY[el];
function nbFail(e, what) { toast(e && e.code === 'unavailable' ? what + ' needs a connection. Try again when you are online.' : 'Something went wrong. Try again in a moment.', 3600); }
async function nbAsk(method, path, body) {
  const r = await ask(method, path, body);
  if (!r.ok) { toast(r.data.message || 'That did not work. Try again in a moment.', 4200); return null; }
  if (r.data.code) NB.data = r.data;
  return r.data;
}
/* Once the account is ready: say when gifts or asks are waiting. */
async function nbCheck() {
  if (!nbCan() || NB.told) return; NB.told = true;
  let d; try { d = await nbAsk('GET', '/api/neighbours'); } catch (e) { return; } if (!d) return;
  if (d.gifts.length && scene === 'home' && ui.sheet.hidden) openGifts();
  else if (d.asks.length) toast(d.asks[0].username + (d.asks.length > 1 ? ' and others want' : ' wants') + ' to be neighbours. Open the journal, then Neighbours.', 5200);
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
    (d.gifts.length ? '<div class="list"><button class="card" data-do="gifts"><canvas data-ic="present" data-size="44"></canvas><span class="tx"><strong>' + d.gifts.length + (d.gifts.length > 1 ? ' gifts wait' : ' gift waits') + ' for you</strong><small>Tap to open.</small></span></button></div>' : '') +
    (d.asks.length ? '<h3>Asking to be neighbours</h3>' + d.asks.map(a => '<div class="card"><span class="tx"><strong>' + esc(a.username) + '</strong><small>typed in your code</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn main" data-do="yes" data-u="' + esc(a.username) + '">Say yes</button><button class="btn" data-do="remove" data-u="' + esc(a.username) + '">No thanks</button></div>').join('') : '') +
    '<h3>Your neighbours · ' + them.length + '</h3>' + (them.length ? them.map(row).join('') : '<p class="dim">None yet.</p>') +
    (waiting.length ? '<h3>Waiting for a yes</h3>' + waiting.map(n => '<div class="card"><span class="tx"><strong>' + esc(n.username) + '</strong><small>has your ask</small></span></div><div class="btns" style="margin:8px 0 14px"><button class="btn" data-do="remove" data-u="' + esc(n.username) + '">Take it back</button></div>').join('') : '') +
    '<div class="btns"><button class="btn main" data-do="ok">Close</button></div>', {
    ok: closeSheet, gifts: openGifts, share: () => nbShare(d.code), copy: () => nbCopy(d.code), newcode: () => openNewCode(d.code),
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
  S.j.visits = (S.j.visits || 0) + 1; save();
  const who = ls.map(l => l.name).filter(Boolean);
  openSheet('<h2>' + esc(n.pet.name) + '\'s nest</h2><canvas data-ic="npic" data-size="210" data-w="300" style="border-radius:14px;max-width:100%"></canvas><p class="dim">' + esc(u) + '\'s Glimmerkin' + (n.gen > 1 ? ', of the ' + esc(genName(n.gen).toLowerCase()) : '') + (who.length ? ', at home with ' + esc(who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]) : '') + '. ' + n.quests + (n.quests === 1 ? ' quest' : ' quests') + ' finished.</p><div class="btns"><button class="btn" data-do="back">Back</button><button class="btn main" data-do="gift"' + ((NB.data && (NB.data.neighbours.find(x => x.username === u) || {}).gifted) ? ' disabled' : '') + '>Send a berry</button></div>', { back: openNeighbours, gift: () => openGiftPick(u) });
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
