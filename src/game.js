/* ===== Shared game state, saving, sound, particles, icons, sheets ===== */
const $ = s => document.querySelector(s);
const app = $('#app'), cv = $('#stage'), ctx = cv.getContext('2d');
const ui = { hud: $('#hud'), hudHome: $('#hud-home'), hudQuest: $('#hud-quest'), bar: $('#bar'), barHome: $('#bar-home'), barQuest: $('#bar-quest'), barBonus: $('#bar-bonus'), barGarden: $('#bar-garden'), barVillage: $('#bar-village'), tray: $('#tray'), sheet: $('#sheet'), scrim: $('#scrim'), toast: $('#toast') };
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let VW = 0, VH = 0, DPR = 1, topIn = 0, botIn = 0;
let S = null, Q = null, scene = 'home', T = 0, touched = false, fresh = false;
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const rnd = (a, b) => a + Math.random() * (b - a);

function toast(msg, ms) { ui.toast.textContent = msg; ui.toast.classList.add('on'); placeToast(); clearTimeout(toast.t); toast.t = setTimeout(() => ui.toast.classList.remove('on'), ms || 2800); }
// A toast over an open sheet sits just above the sheet's top edge, so that it never covers the sheet's title.
function placeToast() {
  const t = ui.toast; t.style.top = ''; if (!ui.sheet || ui.sheet.hidden) return;
  const top = ui.sheet.offsetTop, h = t.offsetHeight, at = t.offsetTop;
  if (at + h + 8 > top) t.style.top = Math.max(8, top - h - 8) + 'px';
}

/* ---------- state ---------- */
const SAVE_KEY = 'glimmerkin.v1';
function newLittle(kind, r, kind2) { const l = { id: 'l' + Math.floor(r.f() * 1e9).toString(36) + Date.now().toString(36).slice(-3), kind, name: makeName(r), seed: r.int(1, 2147483646), xp: 0 }; if (kind2) l.kind2 = kind2; return l; }
/* Room for littles and eggs. The nest holds NEST_ROOM, littles and eggs together, and the burrow in the garden, once
   dug, BURROW_ROOM more. Every place that gives an egg asks eggRoom first (with the eggs a quest has found but not yet
   brought home), and keepEgg puts one in the nest, or in the burrow when the nest is full. It says where, or false. */
const NEST_ROOM = 8, BURROW_ROOM = 8;
const nestRoom = () => NEST_ROOM - S.littles.length - S.eggs.length;
const burrowRoom = () => S.burrow ? BURROW_ROOM - S.burrow.littles.length - S.burrow.eggs.length : 0;
function eggRoom(pending) { return nestRoom() + burrowRoom() - (pending || 0); }
function keepEgg(e) { if (nestRoom() > 0) { S.eggs.push(e); return 'nest'; } if (burrowRoom() > 0) { S.burrow.eggs.push(e); return 'burrow'; } return false; }
const fullLine = () => S.burrow ? 'The nest and the burrow are full' : 'The nest is full';
const GROWN_AT = 6;   // the level at which a little is all grown up: a little bigger, with side tufts and a star
function lookOf(l) { const L = lookFor(l.kind, l.seed, l.kind2); if (littleLevel(l.xp || 0) >= GROWN_AT) { L.grown = true; L.path = pathOf(l); } if (l.mark) L.marks = [l.mark]; if (l.rare) rareLook(L, l.kind, l.rare); return L; }
const grownLine = (l, b, a) => b < GROWN_AT && a >= GROWN_AT ? ' ' + l.name + ' is all grown up' + pathGrown(l) + '.' : '';
function newGame() {
  const seed = (Math.random() * 2147483646) | 0, r = RNG(seed), kinds = r.shuffle(Object.keys(KINDS).slice()).slice(0, 2);
  const s = { v: 1, createdAt: Date.now(), savedAt: 0, lastTick: Date.now(), pet: { name: makeName(r), seed, xp: 0, belly: 62, joy: 55, rest: 100, asleep: false, diet: {} }, littles: kinds.map(k => newLittle(k, r)), party: [], eggs: [], pantry: {}, quests: 0, portals: null, sound: true, dust: 0, seen: [], news: NEWS_V };
  s.party = s.littles.map(l => l.id);
  for (const k of kinds) s.pantry[k] = 2; s.pantry[r.pick(ELS)] = (s.pantry[r.pick(ELS)] || 0) + 2;
  return s;
}
function loadLocal() { try { const s = localStorage.getItem(SAVE_KEY) || (APP ? appCopy() : null);   // the app's own copy after a restore (src/app.js)
  if (s) { const d = JSON.parse(s); if (d && d.v === 1 && d.pet && d.littles) return d; } } catch (e) { } return null; }
function saveLocal() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } if (APP) appKeepSoon(); }
let loadStamp = 0, cloudOk = false, cloudRef = null, cloudReady = false, cloudDirty = false, cloudBusy = false, cloudOff = false, cloudTimer = 0, pendingRemote = null;
// Where the account copy lives: 'claude' inside a Claude artifact, 'server' on the hosted site, '' when there is none.
let cloudKind = '', account = null, signedOut = false, cloudWaiting = false, cloudAsking = false, cloudRetry = 0, cloudAway = false, pendingConflict = null;   // signedOut: the hosted server answered that nobody is signed in
const ACCOUNT_KEY = 'glimmerkin.account';  // which account the creature in this browser belongs to, if any
const GUEST_KEY = 'glimmerkin.guest';      // a guest's creature set aside when its browser signed in to an account that had its own
// Which account copy this browser's copy grew from: { account, rev, savedAt, away }. rev is the server's count of
// that copy; savedAt is this copy's stamp when it was last in step, so anything later was played here since; away
// says some of that was played while the account was out of reach. Hosted site only.
const BASE_KEY = 'glimmerkin.base';
function readBase(id) { try { const b = JSON.parse(localStorage.getItem(BASE_KEY)); return b && (!id || b.account === id) ? b : null; } catch (e) { return null; } }
function writeBase(b) { try { if (b) localStorage.setItem(BASE_KEY, JSON.stringify(b)); else localStorage.removeItem(BASE_KEY); } catch (e) { } }
function inStep(rev, savedAt) { if (cloudKind === 'server' && account) writeBase({ account: account.id, rev, savedAt: savedAt || 0, away: false }); }
function markAway() { const b = readBase(); if (b && !b.away) { b.away = true; writeBase(b); } }
// The Google Play app (android/, src/app.js) serves this page from inside the app and adds window.GlimmerkinApp
// before it runs. It is not the hosted site, though its address is https: there is no account and no server.
const APP = !!window.GlimmerkinApp;
const HOSTED = !APP && !(window.claude && window.claude.use) && /^https?:$/.test(location.protocol);
// savedAt only ever goes up, so a change made here counts as one even on a device whose clock is behind.
function save() {
  touched = true; S.savedAt = Math.max(Date.now(), (S.savedAt || 0) + 1); saveLocal(); if ((HOSTED || APP) && typeof notesSync === 'function') notesSync();   // notes from the nest (src/notes.js)
  if (HOSTED && cloudKind !== 'claude' && (cloudAway || offline())) markAway(); cloudDirty = true; clearTimeout(cloudTimer); cloudTimer = setTimeout(pushCloud, 4000);
}
function validSave(d) { return !!(d && d.v === 1 && d.pet && d.littles); }
function unreachable(what) { const e = new Error(what); e.code = 'unavailable'; return e; }
// Both stores answer the same two questions. get() gives the account copy or null. set() stores this copy,
// and gives back the account copy instead if that one turned out to be newer.
function claudeStore(db, uid) {
  const ref = db.doc('data/users/' + uid + '/save');
  return {
    async get() { const snap = await ref.get(); if (!snap || !snap.exists) return null; const d = snap.data(); try { return d && d.json ? JSON.parse(d.json) : null; } catch (e) { return null; } },
    async set(doc) { await ref.set({ json: JSON.stringify(doc), savedAt: doc.savedAt }); return null; }
  };
}
async function ask(method, path, body) {
  let r; try { r = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); } catch (e) { throw unreachable('offline'); }
  if (r.status >= 500 || r.status === 429) throw unreachable('server');
  let d = null; try { d = await r.json(); } catch (e) { }
  return { status: r.status, ok: r.ok, data: d || {} };
}
// The server's store also keeps rev, the count of the account copy this browser last read or wrote, and sends it
// with each save. A refusal because another device saved in between says so in other.
function serverStore() {
  return {
    rev: null, other: false,
    async get() { const r = await ask('GET', '/api/save'); if (!r.ok) throw new Error('refused'); this.rev = r.data.rev ?? null; return r.data.save || null; },
    async set(doc) {
      const r = await ask('PUT', '/api/save', this.rev === null ? { save: doc } : { save: doc, base: this.rev });
      if (r.status === 409) { this.rev = r.data.rev ?? this.rev; this.other = r.data.error === 'other_device'; return r.data.save || null; }
      if (!r.ok) throw new Error('refused');
      this.rev = r.data.rev ?? this.rev; return null;
    }
  };
}
async function initCloud() {
  if (cloudAsking) return;
  cloudAsking = true; cloudWaiting = false; clearTimeout(cloudRetry);
  try { await askCloud(); } finally { cloudAsking = false; }
}
async function askCloud() {
  try {
    let store = null, foreign = false, guest = false;
    if (window.claude && window.claude.use) {
      const db = await window.claude.use('db'), user = await window.claude.use('user');
      if (!db || !user) return;
      const uid = await user.id(); if (!uid) return;
      store = claudeStore(db, uid); cloudKind = 'claude';
    } else if (HOSTED) {
      const me = await ask('GET', '/api/me');
      if (!me.ok) { signedOut = me.status === 401; showGuest(); return; }      // not signed in: this browser only
      account = me.data; cloudKind = 'server'; if (account.mustChangePassword) return;
      store = serverStore();
      // Whose creature is in this browser? One that is not this account's never overwrites the account copy.
      let owner = null; try { owner = localStorage.getItem(ACCOUNT_KEY); } catch (e) { }
      foreign = !fresh && owner !== account.id; guest = foreign && !owner;
    }
    if (!store) return;
    cloudRef = store;
    let remote = await store.get(); if (!validSave(remote)) remote = null;
    const remoteStamp = remote ? remote.savedAt || 0 : -1; let took = false;
    if (foreign && remote) {
      if (guest) { try { localStorage.setItem(GUEST_KEY, JSON.stringify(S)); } catch (e) { } }
      fresh = true;                                                     // the account copy is the one that counts
    } else if (foreign && !guest) { S = newGame(); afterLoad(); saveLocal(); }      // another account's creature is not copied into this one
    const base = cloudKind === 'server' && remote && !foreign && !fresh ? readBase(account.id) : null;
    if (base) {
      // This browser knows which account copy it grew from, so clocks do not matter: who has played since?
      const theirs = store.rev !== base.rev, mine = (S.savedAt || 0) > base.savedAt;
      if (theirs && mine && base.away) pendingConflict = remote;                   // both: the player chooses
      else if (theirs) { if (scene === 'home') adopt(remote); else pendingRemote = remote; took = true; }   // only there, or barely here
      else if (mine) cloudDirty = true;
      else took = true;
    } else if (remote && (fresh || remoteStamp > loadStamp)) {
      // Otherwise the account copy wins when it is newer than what this browser had when the page opened.
      if (scene === 'home') { adopt(remote); took = true; } else if (fresh) { pendingRemote = remote; took = true; }
    }
    if (cloudKind === 'server') { try { localStorage.setItem(ACCOUNT_KEY, account.id); } catch (e) { } }
    cloudReady = true; cloudAway = false; if (cloudKind === 'server') setTimeout(nbCheck, 1500);   // neighbours (src/neighbours.js)
    if (!base) { if (took || remoteStamp === (S.savedAt || 0)) cloudOk = true; else if ((S.savedAt || 0) > remoteStamp || !S.savedAt) cloudDirty = true; }
    else if (took) cloudOk = true;
    if (cloudOk && !pendingRemote) inStep(store.rev, S.savedAt);
    if (pendingConflict) offerConflict();
    if (cloudDirty) pushCloud();
  } catch (e) {
    cloudReady = false;
    // The hosted server being out of reach is not final: keep playing in this browser and try again.
    // However long that takes: a phone can be offline for days and still catch up when it is back.
    if (cloudKind !== 'claude' && HOSTED && e && e.code === 'unavailable') { cloudRef = null; cloudWaiting = true; cloudAway = true; cloudRetry = setTimeout(initCloud, navigator.onLine === false ? 60000 : 15000); } else cloudOff = true;
  }
}
/* Back online, or back in view after a while away: catch up with the account now rather than at the next try. */
function reconnect() {
  if (!S) return;
  if (cloudWaiting) initCloud();
  else if (cloudDirty) { clearTimeout(cloudTimer); pushCloud(); }
}
window.addEventListener('online', reconnect);
document.addEventListener('visibilitychange', () => { if (!document.hidden) reconnect(); });
function offline() { return navigator.onLine === false; }
// This browser's creature belongs to an account, though the server has not been reached yet to say so.
function accountHere() { try { return !!localStorage.getItem(ACCOUNT_KEY); } catch (e) { return false; } }
function adopt(remote) { S = remote; fresh = false; pendingRemote = null; loadStamp = S.savedAt || 0; afterLoad(); saveLocal(); if (cloudRef) inStep(cloudRef.rev, S.savedAt); toast('Welcome back. ' + S.pet.name + ' was waiting.'); }
async function pushCloud() {
  if (!cloudRef || !cloudReady || cloudBusy || cloudOff || !cloudDirty || pendingRemote || pendingConflict) return;
  cloudBusy = true; cloudDirty = false;
  if (!S.savedAt) S.savedAt = Date.now();
  const stamp = S.savedAt;
  try {
    const newer = await cloudRef.set(S);
    cloudAway = false;
    if (validSave(newer)) {
      // Another device saved in between. If this one was played while out of reach, both copies have something
      // the other lacks, so the player chooses. Otherwise the other device's copy wins, as it always has: now if
      // at the nest, otherwise when the quest ends.
      const b = cloudRef.other && readBase(account && account.id);
      if (b && b.away) { pendingConflict = newer; offerConflict(); }
      else if (scene === 'home') adopt(newer); else pendingRemote = newer;
    } else inStep(cloudRef.rev, stamp);
    cloudOk = true;
  }
  catch (e) { if (e && e.code === 'unavailable') { cloudDirty = true; cloudOk = false; cloudAway = true; } else cloudOff = true; }
  cloudBusy = false; if (cloudDirty) { clearTimeout(cloudTimer); cloudTimer = setTimeout(pushCloud, 8000); }
}
/* On the hosted site, a guest sees a quiet sign at the nest that their creature lives in this browser only. */
function isGuest() { return HOSTED && signedOut && cloudKind !== 'server'; }
function showGuest() { const g = $('#guest'); if (g) g.hidden = !isGuest(); }
function openGuest() {
  const n = esc(S.pet.name);
  openSheet('<h2>Playing as a guest</h2><p>' + n + ' is saved in this browser only. If this browser\'s data is cleared, or you play on another device, ' + n + ' will not be there.</p><p>An account keeps ' + n + ' on any device. It needs a made-up username and a password, nothing else, and ' + n + ' comes with you.</p><div class="btns"><button class="btn main" data-do="join">Create an account</button><button class="btn" data-do="signin">Sign in</button></div><div class="btns"><button class="btn" data-do="ok">Not now</button></div>', {
    ok: closeSheet,
    join: () => { saveLocal(); backLeave(() => location.assign('/join')); },
    signin: () => { saveLocal(); backLeave(() => location.assign('/signin')); }
  });
}
/* Two copies: this device was played while out of reach, and the account was played on another device meanwhile.
   Neither is thrown away without asking. Shown at the nest, between things; until then this device saves here only. */
function offerConflict() {
  if (!pendingConflict || scene !== 'home' || !ui.sheet.hidden) return;
  const theirs = pendingConflict, same = theirs.pet.name === S.pet.name;
  const card = (d, who, act) => '<button class="card" data-do="' + act + '"><canvas data-ic="copy:' + act + '" data-size="64"></canvas><span class="tx"><strong>' + esc(who) + '</strong><small>' + esc(d.pet.name) + ', bond level ' + petLevel(d.pet.xp) + ' · ' + (d.quests || 0) + (d.quests === 1 ? ' quest' : ' quests') + ' · ' + d.littles.length + (d.littles.length === 1 ? ' little' : ' littles') + ' · ' + Math.round(d.dust || 0) + ' stardust</small><small>Last played ' + esc(whenSaved(d.savedAt)) + '</small></span></button>';
  openSheet('<h2>' + (same ? 'Two copies of ' + esc(S.pet.name) : 'Two different creatures') + '</h2><p>This device was played while it was offline, and your account was played on another device in that time. Which one do you want to keep? The other is replaced, so tap Keep a copy first if you want to hold on to this device\'s.</p><div class="list">' + card(S, 'This device', 'mine') + card(theirs, 'Your account, from another device', 'theirs') + '</div><div class="btns"><button class="btn" data-do="copy">Keep a copy</button></div>', {
    mine: () => { pendingConflict = null; closeSheet(); cloudDirty = true; clearTimeout(cloudTimer); pushCloud(); toast(S.pet.name + ' from this device is kept. Your account has it now.'); },
    theirs: () => { const r = pendingConflict; pendingConflict = null; closeSheet(); cloudDirty = false; cloudOk = true; adopt(r); },
    copy: openExport
  });
}
// "today at 14:05", "yesterday at 09:30", "12 November at 18:00".
function whenSaved(t) {
  if (!t) return 'a while ago';
  const d = new Date(t), now = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86400000), time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return (days === 0 ? 'today' : days === 1 ? 'yesterday' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })) + ' at ' + time;
}
function saveNote() {
  if (cloudKind === 'server') {
    if (account.mustChangePassword) return 'Choose a new password on <a href="/account">your account page</a>. Until then progress is saved in this browser only.';
    if (cloudOff) return 'Progress is saved in this browser only. <a href="/signin">Sign in again</a> to save it to your account.';
    if (!cloudOk && offline()) return 'You are offline. Progress is saved on this device and will reach your account, ' + esc(account.username) + ', when you are back online.';
    return (cloudOk ? 'Progress saves to your account, ' + esc(account.username) + ', so it follows you to any device.' : 'Progress is saved in this browser and will reach your account, ' + esc(account.username) + ', when the server can be reached.') + ' <a href="/account">Your account</a>';
  }
  if (HOSTED && !signedOut && accountHere()) return offline() ? 'You are offline. Progress is saved on this device and will reach your account when you are back online.' : 'Progress is saved in this browser and will reach your account when the server can be reached.';
  if (HOSTED && !signedOut && offline()) return 'You are offline. Progress is saved on this device.';
  if (APP) return 'Progress is saved on this phone. Android\'s backup keeps a copy with your Google account when backup is switched on, and Keep a copy gives you a code to move ' + esc(S.pet.name) + ' yourself.';
  if (HOSTED) return 'Progress is saved in this browser only. <a href="/signin">Sign in</a> or <a href="/join">create an account</a> to keep it on any device.';
  return cloudOk && !cloudOff ? 'Progress saves to your Claude account, so it follows you to any device.' : cloudRef && !cloudOff ? 'Progress saves to your Claude account once you have played a little.' : 'Progress is saved in this browser only. Account saving is not reachable right now.';
}
/* A copy of the whole save as a code, to carry a creature somewhere else: paste it into the account page. */
function saveCode() { return 'GLIM1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function openExport() {
  saveLocal();
  openSheet('<h2>Keep a copy</h2><p>This code is ' + esc(S.pet.name) + ' and everything it owns, as of now. ' + (APP ? 'To move it to another phone, paste it into Bring in, under “?” in the app there. To move it to the website, paste it into “Bring in a creature saved somewhere else” on your account page at glimmerkin.flokr.io.' : 'To move it to another Glimmerkin account, paste it into “Bring in a creature saved somewhere else” on the account page.') + '</p><textarea id="save-code" readonly rows="5" aria-label="Save code">' + saveCode() + '</textarea><div class="btns"><button class="btn main" data-do="copy">Copy the code</button><button class="btn" data-do="ok">Done</button></div>', {
    ok: closeSheet,
    copy: async () => {
      const box = $('#save-code'); let done = false;
      try { await navigator.clipboard.writeText(box.value); done = true; } catch (e) { try { box.focus(); box.select(); done = document.execCommand('copy'); } catch (e2) { } }
      toast(done ? 'Copied. Keep it somewhere safe.' : 'Could not copy. Select the code and copy it by hand.');
    }
  });
}
function tickStats() {
  const p = S.pet, now = Date.now(); let dt = (now - (S.lastTick || now)) / 1000; if (dt < 0) dt = 0;
  const away = dt > 600; dt = Math.min(dt, 10 * 3600); S.lastTick = now;
  p.belly = Math.max(Math.min(p.belly, 8), p.belly - dt / 360);
  const toys = S.toys || {}; p.joy = Math.max(Math.min(p.joy, 8), p.joy - dt / 280 * (1 - 0.25 * ((toys.ball ? 1 : 0) + (toys.musicbox ? 1 : 0))));
  const was = p.rest; p.rest = clamp(p.rest + dt / (p.asleep ? 4 / chimeRest() : 60), 0, 100);
  if (p.asleep && !away && was < TRAVEL_REST && p.rest >= TRAVEL_REST) restReady();
  return away;
}
/* The chime stones' tune helps the Glimmerkin rest: once two or more stones play, each one makes sleep a tenth quicker. */
function chimeRest() { return S.chimes >= 2 ? 1 + 0.1 * S.chimes : 1; }
function petById(id) { return S.littles.find(l => l.id === id); }
function partyLittles() { S.party = S.party.filter(id => petById(id)); if (!S.party.length && S.littles.length) S.party = [S.littles[0].id]; return S.party.map(petById); }

/* ---------- sound (tiny synth, no files) ---------- */
let AC = null;
function unlockAudio() { try { if (!S || !S.sound) return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } }
function tone(f, d, type, v, at, f2) {
  const now = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, now); if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + d);
  g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(v || 0.05, now + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g); g.connect(AC.destination); o.start(now); o.stop(now + d + 0.03);
}
function sfx(n, f) {
  if (!S || !S.sound || !AC || AC.state !== 'running') return;
  try {
    switch (n) {
      case 'chirp': tone(880, 0.09, 'sine', 0.05, 0, 1320); tone(1320, 0.1, 'sine', 0.04, 0.08, 1760); break;
      case 'purr': tone(140, 0.16, 'triangle', 0.05, 0, 170); break;
      case 'chomp': tone(300, 0.07, 'square', 0.025, 0, 180); tone(260, 0.07, 'square', 0.025, 0.11, 160); break;
      case 'pick': tone(990, 0.08, 'sine', 0.045, 0, 1480); break;
      case 'shard': tone(1175, 0.14, 'sine', 0.05); tone(1568, 0.2, 'sine', 0.045, 0.09); break;
      case 'skill': tone(392, 0.12, 'triangle', 0.06, 0, 784); tone(1047, 0.18, 'sine', 0.04, 0.1); break;
      case 'hit': tone(180, 0.09, 'sawtooth', 0.035, 0, 90); break;
      case 'no': tone(220, 0.12, 'triangle', 0.05, 0, 165); break;
      case 'step': tone(520, 0.03, 'sine', 0.012); break;
      case 'gate': tone(523, 0.25, 'sine', 0.045); tone(659, 0.25, 'sine', 0.04, 0.12); tone(784, 0.3, 'sine', 0.04, 0.24); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'sine', 0.05, i * 0.1)); break;
      case 'note': tone(f, 1.1, 'sine', 0.028); tone(f * 2, 0.5, 'sine', 0.007); break;
      case 'tinkle': [1568, 2093, 1760, 2349].forEach((q, i) => tone(q, 0.5, 'sine', 0.022, i * 0.07)); break;
      case 'buy': tone(1319, 0.08, 'square', 0.02); tone(1760, 0.2, 'square', 0.02, 0.07); break;
      case 'box': [784, 988, 1175, 988, 1319, 1175, 988, 1568].forEach((q, i) => { tone(q, 0.5, 'triangle', 0.035, i * 0.22); tone(q * 2, 0.25, 'sine', 0.01, i * 0.22); }); break;
      case 'slide': tone(700, 0.3, 'sine', 0.02, 0, 350); break;
      case 'gust': tone(300, 0.5, 'sine', 0.03, 0, 900); tone(600, 0.35, 'triangle', 0.012, 0.1, 1400); break;
      case 'wave': tone(196, 0.9, 'sine', 0.035, 0, 147); tone(392, 0.6, 'sine', 0.012, 0.1, 294); break;
      case 'roar': tone(110, 0.5, 'sawtooth', 0.045, 0, 60); break;
      case 'grow': [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.05, i * 0.13)); break;
    }
  } catch (e) { }
}

/* ---------- particles ---------- */
const parts = [];
function burst(x, y, n, h, o) {
  o = o || {}; if (REDUCED) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (o.v || 90) * (0.35 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 40), g: o.g === undefined ? 160 : o.g, life: 0, max: (o.life || 0.6) * (0.6 + Math.random() * 0.7), kind: o.kind || 'dot', h: h + rnd(-16, 16), size: (o.size || 4) * (0.6 + Math.random() * 0.8) }); }
}
function floatText(x, y, text, color) { parts.push({ x, y, vx: 0, vy: -36, g: 0, life: 0, max: 1.2, kind: 'text', text, color: color || '#ffe58a', size: 15 }); }
function drawParts(c, dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life += dt; if (p.life >= p.max) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.life / p.max;
    if (p.kind === 'text') { c.font = '800 ' + p.size + 'px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(18,12,38,' + a + ')'; c.strokeText(p.text, p.x, p.y); c.globalAlpha = a; c.fillStyle = p.color; c.fillText(p.text, p.x, p.y); c.globalAlpha = 1; }
    else if (p.kind === 'heart') { const s = p.size * (0.7 + 0.5 * a); c.globalAlpha = a; c.fillStyle = hsl(p.h, 90, 72); c.beginPath(); c.moveTo(p.x, p.y + s); c.bezierCurveTo(p.x - s * 2, p.y - s * 0.4, p.x - s * 0.8, p.y - s * 1.6, p.x, p.y - s * 0.5); c.bezierCurveTo(p.x + s * 0.8, p.y - s * 1.6, p.x + s * 2, p.y - s * 0.4, p.x, p.y + s); c.fill(); c.globalAlpha = 1; }
    else if (p.kind === 'star') { c.globalAlpha = a; c.fillStyle = hsl(p.h, 100, 80); starPath(c, p.x, p.y, p.size, p.size * 0.4, 4, p.life * 5); c.fill(); c.globalAlpha = 1; }
    else if (p.kind === 'note') { c.globalAlpha = a; c.font = '800 ' + p.size + 'px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(18,12,38,.6)'; c.strokeText('\u266A', p.x + Math.sin(p.life * 4) * 5, p.y); c.fillStyle = hsl(p.h, 95, 84); c.fillText('\u266A', p.x + Math.sin(p.life * 4) * 5, p.y); c.globalAlpha = 1; }
    else if (p.kind === 'z') { c.globalAlpha = a; c.font = '400 ' + (p.size * (1 + p.life * 0.5)) + 'px "Mystery Quest", fantasy'; c.fillStyle = '#cfe3ff'; c.fillText('z', p.x + Math.sin(p.life * 3) * 6, p.y); c.globalAlpha = 1; }
    else { glow(c, p.x, p.y, p.size * 2.2, p.h, 100, 70, a * 0.8); c.fillStyle = hsl(p.h, 100, 85, a); c.beginPath(); c.arc(p.x, p.y, p.size * 0.5, 0, TAU); c.fill(); }
  }
}

/* ---------- animation helper ---------- */
const anims = [];
function anim(dur, fn) { return new Promise(res => anims.push({ t: 0, dur: Math.max(0.001, dur), fn, res })); }
const wait = s => anim(s, () => { });
function stepAnims(dt) { for (const a of anims.slice()) { a.t += dt; const u = Math.min(1, a.t / a.dur); try { a.fn(u); } catch (e) { } if (u >= 1) { const i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); a.res(); } } }
const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

/* ---------- icons painted onto small canvases ---------- */
function paintIcons(root) {
  (root || document).querySelectorAll('canvas[data-ic]').forEach(k => {
    const size = +k.dataset.size || 32, wd = +k.dataset.w || size, d = Math.min(3, window.devicePixelRatio || 1);
    k.width = Math.round(wd * d); k.height = Math.round(size * d); k.style.width = wd + 'px'; k.style.height = size + 'px';
    const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, wd, size);
    const [kind, a, b, b2] = k.dataset.ic.split(':'), m = size / 2;
    if (kind === 'berry') drawItem(c, { k: 'berry', el: a }, m, m + size * 0.08, size * 2.1, 0);
    else if (kind === 'shard') drawItem(c, { k: 'shard' }, m, m, size * 1.5, 0.4);
    else if (kind === 'dew') drawItem(c, { k: 'dew' }, m, m, size * 1.5, 0);
    else if (kind === 'plank') drawItem(c, { k: 'plank' }, m, m, size * 1.4, 0);
    else if (kind === 'bridge') drawBridge(c, size * 0.08, size * 0.08, size * 0.84, 0, false, true);
    else if (kind === 'egg') drawItem(c, { k: 'egg', hue: +a }, m, m, size * 1.5, 0);
    else if (kind === 'thing') { c.save(); c.beginPath(); c.arc(m, m, size / 2, 0, TAU); c.clip(); drawThing(c, k.dataset.ic.slice(6), m, m, size * 0.84, 0.5); c.restore(); }
    else if (kind === 'kind') drawCreature(c, lookFor(a, 4000 + Object.keys(KINDS).indexOf(a) * 17), m, size * 0.93, size * 0.54, 0, { still: true, noShadow: true, glow: 0.2 });
    else if (kind === 'npic') { if (NB.pic) drawPic(c, NB.pic, wd, size); }
    else if (kind === 'mark') drawMark(c, a, m, size);
    else if (kind === 'nblit') { const q = nbLittleRef(a); if (q) drawCreature(c, nbLittleLook(q), m, size * 0.93, size * 0.54, 0, { still: true, noShadow: true, glow: 0.2 }); }
    else if (kind === 'nbpet') { const P = nbPet(a); if (P) drawCreature(c, petLook(P), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 }); }
    else if (kind === 'lbook') drawBookIcon(c, a, b, b2 === '1', m, size);
    else if (kind === 'book') { c.fillStyle = '#ffcf6b'; c.strokeStyle = '#3b230c'; c.lineWidth = Math.max(1, size * 0.06); c.lineJoin = 'round'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(m, size * 0.28); c.quadraticCurveTo(m + sd * size * 0.2, size * 0.16, m + sd * size * 0.4, size * 0.24); c.lineTo(m + sd * size * 0.4, size * 0.76); c.quadraticCurveTo(m + sd * size * 0.2, size * 0.68, m, size * 0.8); c.closePath(); c.fill(); c.stroke(); } }
    else if (kind === 'little') { const l = petById(a) || burrowLittle(a); if (l) { const L = lookOf(l); drawCreature(c, L, m, size * 0.93, size * 0.54, 0, { still: true, noShadow: true, glow: 0.2 }); } }
    else if (kind === 'copy') { const d = a === 'theirs' ? pendingConflict : S; if (d) drawCreature(c, petLook(d.pet), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 }); }
    else if (kind === 'game') { if (GAMES[a]) { glow(c, m, m, size * 0.5, 120, 60, 70, 0.25); GAMES[a].icon(c, m, m, size * 0.42); } }
    else if (kind === 'pennant') { c.save(); c.translate(m, size * 0.18); drawPennant(c, 0, 0, size * 0.62, a, true); c.restore(); }
    else if (kind === 'elderform') { const e = S.elders[+a]; if (e) drawCreature(c, petLook(Object.assign({}, e, { form: b, wear: null, crown: null })), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 }); }
    else if (kind === 'form') drawCreature(c, petLook(Object.assign({}, S.pet, { xp: 1e6, form: a, wear: null, crown: null })), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 });   // the Glimmerkin as it would look in a form (4.2.2)
    else if (kind === 'kin') drawCreature(c, petLook(S.pet), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 });
    else if (kind === 'elder') { const e = S.elders[+a]; if (e) drawCreature(c, petLook(e), m, size * 0.93, size * 0.56, 0, { still: true, noShadow: true, glow: 0.2 }); }
    else if (kind === 'heir') drawStarlitEgg(c, m, m, size * 1.4, 0.5, 0);
    else if (kind === 'crest') drawCrestRing(c, m, m, size * 0.34);
    else if (kind === 'phone') { const pw = size * 0.5, ph = size * 0.88, px = m - pw / 2, py = (size - ph) / 2; glow(c, m, m, size * 0.5, 270, 80, 65, 0.25); rrect(c, px, py, pw, ph, size * 0.09); c.fillStyle = '#120d22'; c.fill(); c.strokeStyle = '#b9aedb'; c.lineWidth = Math.max(1.5, size * 0.035); c.stroke(); rrect(c, m - size * 0.15, m - size * 0.17, size * 0.3, size * 0.3, size * 0.07); c.fillStyle = '#2b1f5c'; c.fill(); drawCreature(c, petLook(S.pet), m, m + size * 0.11, size * 0.2, 0, { still: true, noShadow: true, glow: 0 }); }
    else if (kind === 'ob') drawOb(c, a, 2, 2, size - 4, 1, false, 7, BIOMES[0]);
    else if (kind === 'padlock') drawPadlock(c, m, m, size * 0.9);
    else if (kind === 'relic') drawRelic(c, size * 0.04, size * 0.02, size * 0.92, 0.5, a, b === 'done', true);
    else if (kind === 'puzzle') drawPuzzle(c, size * 0.04, size * 0.02, size * 0.92, 0.5, a, +(b || 0), true);
    else if (kind === 'treat') drawTreatIcon(c, size, a);
    else if (kind === 'rosette') drawRosette(c, m, size * 0.36, size * 0.3, (ROSETTE[a] || ROSETTE[4]).col);
    else if (kind === 'vbuild') drawVBuild(c, a, size / 2, size * 0.92, size * 0.8, 0);
    else if (kind === 'trial') drawTrialArch(c, size * 0.04, size * 0.02, size * 0.92, 0.5, { id: a, done: b === 'won', sealed: b === 'sealed' }, true);
    else if (kind === 'vault') drawVault(c, size * 0.04, size * 0.02, size * 0.92, 0.5, a === 'open', true);
    else if (kind === 'calm') drawCalm(c, { g: +a }, m, size * 0.92, size * 0.9, 0);
    else if (kind === 'gloom') drawGloom(c, { g: +a, tough: +b, boss: !!b2 }, m, size * (b2 ? 0.96 : 0.9), size * (b2 ? 0.74 : 0.9), 0);
    else if (kind === 'journey') drawJourneyMap(c, wd, size);
    else if (kind === 'gmap') drawGardenMap(c, wd, size);
    else if (kind === 'pic') { const pic = S.pics[+a]; if (pic) drawPic(c, pic, wd, size); }
    else if (kind === 'present') { glow(c, m, m, size * 0.5, 350, 90, 70, 0.3); drawPresent(c, m, size * 0.9, size * 0.62); }
    else if (kind === 'piece') drawPieceIcon(c, a, size);
    else if (kind === 'burrow') drawBurrowRoom(c, wd, size, T);
    else if (kind === 'away') paintAway(c, a, b, wd, size);
    else if (kind === 'post') drawPostBag(c, wd, size);
    else if (kind === 'build') drawBuildIcon(c, a, size);
    else if (kind === 'favour') drawFavour(c, m, m, size * 0.92);
    else if (kind === 'board') drawReqBoard(c, m, m + size * 0.08, size * 0.95);
    else if (kind === 'mound') { c.save(); c.beginPath(); c.arc(m, m, size / 2, 0, TAU); c.clip(); c.fillStyle = '#3e8a3a'; c.fillRect(0, 0, size, size); drawMound(c, m, size * 0.82, size * 0.62, 0.5, 0); c.restore(); }
    else if (kind === 'errand') drawErrandIcon(c, a, b, +b2, size);
    else if (kind === 'plate') drawPlate(c, 2, 2, size - 4, 0, false);
    else if (kind === 'gate') drawGate(c, 2, 2, size - 4, 0, false, BIOMES[5], 3);
    else if (kind === 'portal') drawPortal(c, 0, 0, size, 0.6, true);
    else if (kind === 'secret') drawSecretDoor(c, 0, 0, size, 0.6);
    else if (kind === 'visitor') { const v = visitorById(a); if (v) drawVisitor(c, v, m, m * 1.08, size * 0.66, 1.3, 0, true); }
    else if (kind === 'flower') drawFlower(c, a, m, size * 0.96, size * 1.02, 0, 3, { still: true, shine: b === 'g' });
    else if (kind === 'heart') { const s = size * 0.36, x = m, y = m - s * 0.1; c.beginPath(); c.moveTo(x, y + s * 1.3); c.bezierCurveTo(x - s * 2, y, x - s * 0.8, y - s * 1.5, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.8, y - s * 1.5, x + s * 2, y, x, y + s * 1.3); c.closePath(); if (a === '1') { c.fillStyle = '#ff8fb3'; c.fill(); } else { c.strokeStyle = '#ff8fb3'; c.globalAlpha = 0.8; c.lineWidth = Math.max(1.2, size * 0.08); c.lineJoin = 'round'; c.stroke(); c.globalAlpha = 1; } }
    else if (kind === 'moon') { glow(c, m, m, size * 0.5, 215, 90, 75, 0.4); c.fillStyle = '#dfe9ff'; c.beginPath(); c.arc(m - 1, m, size * 0.3, 0.5 * Math.PI, 1.5 * Math.PI); c.arc(m + size * 0.12, m, size * 0.25, 1.5 * Math.PI, 0.5 * Math.PI, true); c.closePath(); c.fill(); }
    else if (kind === 'paw') { c.fillStyle = '#86e8c8'; glow(c, m, m, size * 0.5, 160, 80, 70, 0.3); c.beginPath(); c.ellipse(m, m + size * 0.12, size * 0.2, size * 0.16, 0, 0, TAU); c.fill(); for (const [dx, dy] of [[-0.24, -0.08], [-0.09, -0.24], [0.09, -0.24], [0.24, -0.08]]) { c.beginPath(); c.arc(m + dx * size, m + dy * size, size * 0.075, 0, TAU); c.fill(); } }
    else if (kind === 'biome') { const B = BIOMES.find(x => x.id === a) || BIOMES[0], g = c.createLinearGradient(0, 0, 0, size); g.addColorStop(0, B.bg[0]); g.addColorStop(1, B.bg[1]); rrect(c, 0, 0, size, size, size * 0.2); c.fillStyle = g; c.fill(); c.save(); c.clip(); const ts = size / 2; drawWall(c, 0, 0, ts, B, 11); drawWall(c, ts, 0, ts, B, 23); drawFloor(c, 0, ts, ts, B, 5); drawFloor(c, ts, ts, ts, B, 9); drawPortal(c, ts * 0.5, ts * 0.55, ts, 0.8, true); c.restore(); }
  });
}

/* ---------- sheets ---------- */
let sheetHandlers = {}, sheetOnClose = null;
/* A sheet that opens with a title keeps it in a bar at the top while the sheet scrolls, with a close button that
   does what tapping outside the sheet does. The last row of buttons stays at the bottom (the CSS pins it). */
function sheetHead() {
  let h = ui.sheet.firstElementChild; if (h && h.tagName === 'DIV' && h.firstElementChild && h.firstElementChild.tagName === 'H2') h = h.firstElementChild;   // a sheet in a wrapper, like the cooking pot's
  if (!h || h.tagName !== 'H2') return;
  const bar = document.createElement('div'); bar.className = 'shead'; h.parentNode.insertBefore(bar, h); bar.appendChild(h);
  const x = document.createElement('button'); x.className = 'shx'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
  x.addEventListener('click', () => { if (!ui.sheet.dataset.lock) closeSheet(); }); bar.appendChild(x);
}
/* A button on a sheet that cannot be used yet: greyed out, and a tap says why in a toast instead of doing nothing. */
const lockedAttrs = (why, cls) => ' class="btn' + (cls ? ' ' + cls : '') + ' locked" aria-disabled="true" data-why="' + esc(why) + '"';
/* A sheet button's class: shut with a reason when there is one, open otherwise. */
const btnAttrs = (cls, why) => why ? lockedAttrs(why, cls) : ' class="btn' + (cls ? ' ' + cls : '') + '"';
// A tap on the canvas that opens a sheet ends on pointerup, and on a touch screen the browser then sends a click to
// whatever is under the finger. Above the sheet that is the scrim, which would close the sheet at once, so a click
// on the scrim that soon after a sheet opened is that same tap, not a new one.
let sheetAt = 0;
const SHEET_GHOST_MS = 500;
function openSheet(html, handlers, onClose) {
  sheetAt = Date.now(); ui.sheet.innerHTML = html; sheetHandlers = handlers || {}; sheetOnClose = onClose || null; sheetHead();
  ui.sheet.hidden = false; ui.scrim.hidden = false; ui.sheet.scrollTop = 0; paintIcons(ui.sheet); placeToast();
}
function closeSheet() { if (ui.sheet.hidden) return; ui.sheet.hidden = true; ui.scrim.hidden = true; placeToast(); const f = sheetOnClose; sheetOnClose = null; if (f) f(); }
ui.scrim.addEventListener('click', () => { if (!ui.sheet.dataset.lock && Date.now() - sheetAt > SHEET_GHOST_MS) closeSheet(); });
ui.sheet.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (b.classList.contains('locked')) { if (b.dataset.why) toast(b.dataset.why, 4600); return; }   // see lockedAttrs
  unlockAudio(); const f = sheetHandlers[b.dataset.do]; if (f) f(b.dataset, b);
});
function pips(n, max) { let s = '<span class="pips" aria-label="' + n + ' of ' + max + ' sparks">'; for (let i = 0; i < max; i++) s += '<u class="' + (i < n ? 'f' : '') + '"></u>'; return s + '</span>'; }
function skillLine(l) { return kindsOf(l).map(k => KINDS[k].does + '. ' + KINDS[k].perk + ': ' + KINDS[k].perkText).join(' ') + (l.charm ? ' Wears the ' + CHARMS[l.charm].name.toLowerCase() + '.' : ''); }
function kindLabel(l) { const ks = kindsOf(l); return ks.length > 1 ? 'Twin ' + ks.map(k => KINDS[k].label).join(' and ') : rareName(l) + ' · ' + KINDS[l.kind].label; }
