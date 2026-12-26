/* ===== Little games (4.3.3): once a day one little asks to play a short game of its own ===== */
/* Each game adds itself to GAMES with: name, kind (the kind of little it belongs to), rule (one word for the top),
   line (one sentence for the ask), hint, text (its rule in full), icon(c, x, y, r), start(b), draw(b, c, dt), end(b, early)
   which returns { score, goal, label, line }, and any of down(b, pt), move(b, pt), up(b, pt, tap). A game sets b.played
   on the first move that counts. A game that can end early (sparks, splashes or misses running out) also gives ends,
   one sentence on how. Games are played in the bonus world's frame (scene 'bonus', BW with lg set). Each kind of
   little has two games. */
const GAMES = {};
const GAME_XP = 3, GAME_JOY = 8;
const gameIds = () => Object.keys(GAMES);
const gamesOf = l => gameIds().filter(id => GAMES[id].kind === l.kind);
const gameOf = l => gamesOf(l)[0] || null;
/* Today's ask: a little, chosen from the day and the creature's seed, and one of its kind's games, the one it has played
   less (either, from the day, when they are even). A little whose kind has no game of its own asks for the game played
   least. */
function ensureGameAsk() {
  const day = localDay(); if (S.gask && S.gask.day === day) return S.gask;
  S.gask = null; if (!unlocked('games') || !S.littles.length || !gameIds().length) return null;
  const r = RNG((day * 733 + S.pet.seed * 11) >>> 0), pool = S.littles.length > 1 && S.lwish ? S.littles.filter(l => l.id !== S.lwish.id) : S.littles, l = r.pick(pool);
  const played = id => ((S.j.games || {})[id] || {}).n || 0, least = gameIds().sort((a, b) => played(a) - played(b) || a.localeCompare(b));
  const own = gamesOf(l).sort((a, b) => played(a) - played(b)), even = own.filter(id => played(id) === played(own[0]));
  S.gask = { day, id: l.id, g: own.length ? even[r.int(0, even.length - 1)] : least[0], done: false };
  return S.gask;
}
const gameAskLive = () => { const a = S.gask; return unlocked('games') && a && !a.done && a.day === localDay() && GAMES[a.g] && petById(a.id) ? a : null; };
function drawGameAsk(c, H, bs) {
  H.gbubble = null; const a = gameAskLive(), f = a && litOf(a.id); if (!f || H.carry && H.carry.id === f.l.id || S.pet.asleep || H.copy) return;
  if (!bubbleTurn('game', f.x + (f.x < H.cx ? -1 : 1) * bs * 0.16, f.y - bs * 0.5)) return;   // one bubble at a time (4.3.12)
  const sd = f.x < H.cx ? -1 : 1, r = Math.max(13, bs * 0.13), x = clamp(f.x + sd * bs * 0.3, r + 6, VW - r - 6), y = f.y - bs * 0.74 + Math.sin(T * 2.2 + 1) * 2; H.gbubble = { x, y };   // kept on screen for a little at the edge
  c.fillStyle = 'rgba(245,240,255,.95)'; c.beginPath(); c.arc(f.x + sd * bs * 0.1, f.y - bs * 0.46, r * 0.17, 0, TAU); c.fill(); c.beginPath(); c.arc(f.x + sd * bs * 0.18, f.y - bs * 0.56, r * 0.26, 0, TAU); c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,207,107,' + (0.55 + 0.35 * Math.sin(T * 3)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.stroke();
  GAMES[a.g].icon(c, x, y, r * 0.8);
}
function openGameAsk() {
  const a = gameAskLive(); if (!a) return; const l = petById(a.id), D = GAMES[a.g];
  openSheet('<h2>' + esc(l.name) + ' wants to play</h2><div class="card"><canvas data-ic="little:' + l.id + '" data-size="64"></canvas><div class="tx"><strong>' + esc(D.name) + '</strong><small>' + esc(D.line) + '</small></div></div>' +
    '<p class="dim">A few minutes, and nothing you have can be lost. Playing gives ' + esc(l.name) + ' ' + GAME_XP + ' experience, cheers up ' + esc(S.pet.name) + ' and earns 5 to 15 stardust.</p>' +
    '<div class="btns"><button class="btn" data-do="no">Not now</button><button class="btn main" data-do="go">Play with ' + esc(l.name) + '</button></div>', { no: closeSheet, go: () => { closeSheet(); const b = gameAskLive(); if (b) startGame(b.g, petById(b.id), true); } });
}
function startGame(id, l, paid) {
  if (!l || !GAMES[id] || scene !== 'home') return; const D = GAMES[id], seed = ((Date.now() / 1000 | 0) ^ (l.seed * 31)) >>> 0;
  ui.tray.hidden = true; home.ptr = null; home.carry = null;
  BW = { lg: true, gid: id, D, l, f: { l, L: lookOf(l), kinds: kindsOf(l) }, paid: !!paid, played: false, seed, name: D.name, B: { bg: ['#1a1240', '#2a1c4a'] }, lits: [], t: 0, over: false, count: '', loot: { dust: 0, berries: {}, eggs: [] }, x: 0, y: 0, w: 1, h: 1 };
  scene = 'bonus'; ui.toast.classList.remove('on'); ui.barBonus.innerHTML = '<button data-b="leave">Back to the nest</button>';
  layoutBonus(); D.start(BW); setSceneUI(); bonusHud(); $('#q-biome').textContent = 'A game with ' + l.name; $('#q-rule').textContent = D.rule; $('#q-bag').hidden = true; sfx('gate');
}
/* The game is over: finished, or left from the bar. A game a little asked for pays; one played at any other time, from
   the journal or a little's sheet, does not. */
function gameOver(b, early) {
  const D = b.D, res = D.end(b, early), l = petById(b.l.id);
  if (early && !b.played) { gameLeave(b); return; }
  S.j.games = S.j.games || {}; const J = S.j.games[b.gid] || (S.j.games[b.gid] = { n: 0, best: 0 }); J.n++; const best = res.score > J.best; if (best) J.best = res.score;
  const lines = [], loot = []; let up = null;
  if (b.paid) {
    const pd = pathGame(l), dust = gamePay(res.score, res.goal) + pd; S.dust += dust; if (pd) lines.push(l.name + ', a Player, earns ' + pd + ' more stardust for asking.'); up = gainXp(dust); loot.push('<span><canvas data-ic="shard" data-size="26"></canvas>' + dust + ' stardust</span>');
    if (S.gask) S.gask.done = true; S.pet.joy = clamp(S.pet.joy + GAME_JOY, 0, 100);
    if (l) { const a0 = littleLevel(l.xp || 0); l.xp = (l.xp || 0) + GAME_XP; credit(l, 'p', GAME_XP); const a1 = littleLevel(l.xp); lines.push(l.name + ' gains ' + GAME_XP + ' experience' + (a1 > a0 ? ' and reached level ' + a1 + '.' : '.') + grownLine(l, a0, a1) + ' ' + S.pet.name + ', who watched every move, is happier for it.'); }
    if (res.score >= res.goal && l) { const k = l.kind; S.pantry[k] = (S.pantry[k] || 0) + 1; loot.push('<span><canvas data-ic="berry:' + k + '" data-size="26"></canvas>1</span>'); lines.push('For reaching the goal, ' + l.name + ' gives you ' + (/^[AEIOU]/.test(BERRY[k]) ? 'an ' : 'a ') + BERRY[k] + '.'); }
  } else { const fl = fairGameEnd(b, res); lines.push(fl || 'Just for fun: stardust comes only when a little asks, but your best is kept.'); }
  if (up) lines.unshift(up);
  save(); sfx('win');
  openSheet('<h2>' + (res.score >= res.goal ? 'Well played!' : 'Good game!') + '</h2><div class="card"><canvas data-ic="little:' + b.l.id + '" data-size="64"></canvas><div class="tx"><strong>' + esc(D.name) + ': ' + esc(res.label) + '</strong><small>' + esc(res.line) + ' ' + (best ? 'Your best yet.' : 'Your best is ' + esc(D.best(J.best)) + '.') + '</small></div></div>' +
    (loot.length ? '<div class="loot">' + loot.join('') + '</div>' : '') + '<p class="dim">' + esc(lines.join(' ')) + '</p><div class="btns"><button class="btn" data-do="again">Play again for fun</button><button class="btn main" data-do="ok">Back to the nest</button></div>', { ok: closeSheet, again: () => { closeSheet(); startGame(b.gid, petById(b.l.id) || gamePlayer(b.gid), false); } }, () => gameLeave(b));
}
function gameLeave(b) {
  if (BW !== b) return; BW = null; scene = 'home'; $('#q-bag').hidden = false; setSceneUI(); rebuildHome(); updateHud();
  const f = litOf(b.l.id); if (f) { f.moodT = 1.6; burst(f.x, f.y - home.baseS * 0.3, 14, 330, { kind: 'heart', v: 100, size: 4, life: 1 }); }
}
function openGameRule() {
  const D = BW.D; openSheet('<h2>' + esc(D.name) + '</h2><p>' + esc(D.text) + '</p><p class="dim">' + (D.ends ? esc(D.ends) + ' Nothing you have is ever lost: only a better or a smaller score.' : 'A little game. Nothing can go wrong, and there is no losing: only a better or a smaller score.') + '</p><div class="btns"><button class="btn main" data-do="ok">Got it</button></div>', { ok: closeSheet });
}
/* Playing at any time: the journal's page lists every game from the day little games open, and a little's sheet offers
   its own kind's game. Both are just for fun; when the little is the one asking today, its sheet opens the ask. */
function gamePlayer(id) { const D = GAMES[id]; return S.littles.find(l => l.kind === D.kind) || S.littles.find(l => kindsOf(l).includes(D.kind)) || S.littles[0]; }
const gamesOpen = () => unlocked('games') && S.littles.length > 0 && gameIds().length > 0;
const playedLine = n => 'Played ' + (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
function gameSection(l) {
  const ids = gamesOpen() ? gamesOf(l) : []; if (!ids.length) return ''; const a = gameAskLive();
  return '<h3>Little game' + (ids.length > 1 ? 's' : '') + '</h3>' + ids.map(id => { const D = GAMES[id], J = (S.j.games || {})[id], asks = a && a.id === l.id && a.g === id;
    return '<button class="card" data-do="game" data-id="' + id + '" style="margin-bottom:8px"><canvas data-ic="game:' + id + '" data-size="48"></canvas><span class="tx"><strong>' + esc(D.name) + '</strong><small>' + (asks ? esc(l.name) + ' is asking to play today.' : 'Play at any time, just for fun.') + '</small><small>' + (J && J.n ? 'Best: ' + esc(D.best(J.best)) : 'Not played yet') + '</small></span><span class="tag">Play</span></button>'; }).join('');
}
function playLittleGame(lid, gid) {
  const l = petById(lid), ids = l && gamesOpen() ? gamesOf(l) : [], id = ids.includes(gid) ? gid : ids[0]; if (!id) return; const a = gameAskLive();
  if (a && a.id === lid && a.g === id) { openGameAsk(); return; }
  closeSheet(); startGame(id, l, false);
}
function openGames() {
  const J = S.j.games || {};
  openSheet('<h2>Little games</h2><p class="dim">Every little game, to play whenever you like. Played here they are just for fun: stardust comes only when a little asks.</p>' +
    gameIds().map(id => { const D = GAMES[id], l = gamePlayer(id), n = (J[id] || {}).n || 0; return '<button class="card" data-do="play" data-id="' + id + '" style="margin-bottom:8px"><canvas data-ic="' + (l ? 'little:' + l.id : 'game:' + id) + '" data-size="48"></canvas><span class="tx"><strong>' + esc(D.name) + '</strong><small>' + (l && l.kind === D.kind ? esc(l.name) + '\'s game' : l ? 'With ' + esc(l.name) : '') + (n ? ' · best: ' + esc(D.best(J[id].best)) : '') + '</small><small>' + (n ? playedLine(n) : 'Not played yet') + '</small></span><span class="tag">Play</span></button>'; }).join('') +
    '<div class="btns"><button class="btn main" data-do="back">Back to the journal</button></div>', { back: openJournal, play: d => { closeSheet(); startGame(d.id, gamePlayer(d.id), false); } });
}
