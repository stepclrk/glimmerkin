/* ===== Grown-up paths (4.3.11) ===== */
/* A little grows up into one of three paths, by how it has spent its time: an Adventurer (quests), a Player (little games,
   wishes and making up) or a Homebody (treats at the nest and tending the garden). Each little counts the experience it
   gains from each in `did` (`q`, `p`, `h`); the path is fixed, as `path`, the moment it grows up. Quest experience
   counts half, since quests give the most. A little that grew up before paths existed, or one with nothing counted,
   takes the path its personality leans to. There is no wrong path. Each brings a small gift outside quests and
   something to wear: a satchel, a ribbon or a flower. */
const PATHS = {
  adv: { name: 'Adventurer', text: 'Brings home 2 more stardust from every quest it finishes.', from: 'quests' },
  play: { name: 'Player', text: 'Earns 3 more stardust when it asks you to play its game.', from: 'games and play' },
  home: { name: 'Homebody', text: 'Brings in a berry of its kind from the garden once a day.', from: 'the nest and the garden' }
};
const PATH_LEAN = { bold: 'adv', bossy: 'adv', cheeky: 'play', dreamy: 'play', shy: 'home', tidy: 'home', peckish: 'home', soft: 'play' };
const ADV_DUST = 2, PLAY_DUST = 3, HOME_MAX = 3;
function credit(l, how, n) { if (!l || !n) return; l.did = l.did || {}; l.did[how] = (l.did[how] || 0) + n; }
function decidePath(l) {
  const d = l.did || {}, sc = { adv: (d.q || 0) / 2, play: d.p || 0, home: d.h || 0 }, best = Math.max(sc.adv, sc.play, sc.home);
  if (!best) return PATH_LEAN[persona(l)];
  const top = Object.keys(sc).filter(k => sc[k] === best); return top.includes(PATH_LEAN[persona(l)]) ? PATH_LEAN[persona(l)] : top[0];
}
/* The little's path: fixed when it is first asked for once the little is grown up. */
function pathOf(l) { if (!l || littleLevel(l.xp || 0) < GROWN_AT) return null; if (!l.path || !PATHS[l.path]) l.path = decidePath(l); return l.path; }
const pathGrown = l => { const p = pathOf(l); return p ? ', as ' + (p === 'adv' ? 'an ' : 'a ') + PATHS[p].name : ''; };
function pathSection(l) {
  const p = pathOf(l), d = l.did || {};
  if (!p) return '<h3>Growing up</h3><p class="dim">At level ' + GROWN_AT + ' ' + esc(l.name) + ' grows up as an Adventurer, a Player or a Homebody, by how it spends its time: ' + (d.q || d.p || d.h ? 'so far mostly ' + PATHS[decidePath(l)].from + '.' : 'quests, games and play, or the nest and the garden.') + '</p>';
  return '<h3>Grown up</h3><p class="dim"><b>' + PATHS[p].name + '.</b> ' + esc(PATHS[p].text) + '</p>';
}
/* An Adventurer back from a finished quest. */
function pathQuest(q) {
  const ls = q.lits.map(f => f.l).filter(l => pathOf(l) === 'adv'); if (!ls.length) return { dust: 0, lines: [] };
  return { dust: ADV_DUST * ls.length, lines: [ls.map(l => l.name).join(' and ') + (ls.length > 1 ? ' brought home souvenirs: ' : ' brought home a souvenir: ') + ADV_DUST * ls.length + ' stardust.'] };
}
/* A Player who asked for a game. */
const pathGame = l => pathOf(l) === 'play' ? PLAY_DUST : 0;
/* Homebodies bring in a berry each, once a local day, at most three. */
function pathTick() {
  const day = localDay(); if (S.hbDay === day || scene !== 'home' || S.pet.asleep) return;
  const hs = S.littles.filter(l => pathOf(l) === 'home').slice(0, HOME_MAX); S.hbDay = day; if (!hs.length) return;   // nothing brought in: kept with the next save, so opening the game saves nothing by itself
  hs.forEach(l => { S.pantry[l.kind] = (S.pantry[l.kind] || 0) + 1; });
  save(); updateHud();
  toast(hs.length === 1 ? hs[0].name + ' brought in ' + (/^[AEIOU]/.test(BERRY[hs[0].kind]) ? 'an ' : 'a ') + BERRY[hs[0].kind] + ' from the garden.' : hs.map(l => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' brought in a berry each from the garden.', 3600);
}
/* What each path wears: a satchel across the body, a ribbon bow on the head, a flower by an ear. */
function drawPath(c, L, G) {
  const { cx, cy, w, h, lw } = G, s = G.s * (L.path === 'adv' ? 1 : 1.4); c.save(); c.lineWidth = lw; c.strokeStyle = '#2a1608';
  if (L.path === 'adv') {
    c.strokeStyle = '#8a5a2b'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(cx - w * 0.62, cy - h * 0.55); c.lineTo(cx + w * 0.55, cy + h * 0.55); c.stroke();
    c.fillStyle = '#b07a3c'; c.strokeStyle = '#4a2a10'; c.lineWidth = lw; c.beginPath(); c.roundRect ? c.roundRect(cx + w * 0.42, cy + h * 0.35, s * 0.2, s * 0.16, s * 0.03) : c.rect(cx + w * 0.42, cy + h * 0.35, s * 0.2, s * 0.16); c.fill(); c.stroke();
    c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(cx + w * 0.42 + s * 0.1, cy + h * 0.35 + s * 0.06, s * 0.025, 0, TAU); c.fill();
  } else if (L.path === 'play') {
    const x = cx + w * 0.35, y = cy - h * 0.92; c.fillStyle = '#ff7fb0';
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.16, y - s * 0.12, x + sd * s * 0.17, y + s * 0.02); c.quadraticCurveTo(x + sd * s * 0.1, y + s * 0.06, x, y); c.fill(); c.stroke(); }
    c.fillStyle = '#ffb3d0'; c.beginPath(); c.arc(x, y, s * 0.035, 0, TAU); c.fill(); c.stroke();
  } else if (L.path === 'home') {
    const x = cx - w * 0.6, y = cy - h * 0.72;
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.fillStyle = '#fff6e0'; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.055, y + Math.sin(a) * s * 0.055, s * 0.04, s * 0.025, a, 0, TAU); c.fill(); }
    c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(x, y, s * 0.032, 0, TAU); c.fill();
  }
  c.restore();
}
