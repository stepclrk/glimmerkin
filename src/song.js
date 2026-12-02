/* ===== The nest's song (4.3.10) ===== */
/* Every kind of little hums a line of its own, all in one key over four bars (C, A minor, F, G). The nest sings what the
   littles at home can make: each kind once, however many of it there are; a twin hums both its kinds; a grown-up little
   adds an echo an octave up; and a Mythic Glimmerkin carries the tune on top. The song plays once a few seconds after the
   nest first shows, then at most every three minutes while the player stays, and whenever Sing is pressed in Littles.
   Singers bob and send up notes as their line plays; those draw on the nest's own numbers (`playR`), not Math.random. On its own the song only starts when sound is on and playing; pressed in Littles, it plays silently with sound off and the littles still bob. */
const SONG_STEP = 0.3, SONG_BARS = 4, SONG_FIRST = 6, SONG_EVERY = 180;
const SONG_CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];   // C, A minor, F, G
const SONG_TUNE = [[76, 0, 74, 72, 0, 67, 0, 0], [72, 0, 69, 0, 72, 74, 76, 0], [77, 0, 76, 74, 72, 0, 69, 0], [71, 0, 74, 0, 79, 0, 0, 0]];
const SONG_KINDS = ['stone', 'ember', 'tide', 'bloom', 'gale', 'glow'];   // the order a song is built up in
/* The notes a kind hums in one bar: [step, midi note] pairs. */
function songLine(k, bar) {
  const ch = SONG_CHORDS[bar], root = ch[0];
  if (k === 'stone') return [[0, 36], [4, 36], [6, 36]];
  if (k === 'ember') return [[0, root - 12], [3, root - 5], [4, root - 12], [6, ch[2] - 12]];
  if (k === 'tide') return [0, 1, 2, 3, 4, 5, 6, 7].map(s => [s, [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0], ch[1]][s]]);
  if (k === 'bloom') return [[2, ch[1] + 12], [2, ch[2] + 12], [6, ch[1] + 12], [6, ch[2] + 12]];
  if (k === 'gale') return [[0, ch[2] + 24]];
  if (k === 'glow') return bar % 2 ? [[1, 96], [5, 91], [7, 93]] : [[3, 88]];
  return [];
}
const SONG_VOICE = { stone: ['sine', 0.22, 0.06], ember: ['triangle', 0.28, 0.05], tide: ['sine', 0.32, 0.03], bloom: ['triangle', 0.16, 0.018], gale: ['sine', 2.2, 0.014], glow: ['sine', 0.6, 0.012], kin: ['sine', 0.5, 0.032] };
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
/* Who sings: the kinds at home in the nest, which of them have a grown-up little, and whether the Glimmerkin is Mythic. */
function songSingers() {
  const ks = new Set(), grown = new Set();
  for (const l of S.littles) for (const k of kindsOf(l)) { ks.add(k); if (littleLevel(l.xp || 0) >= GROWN_AT) grown.add(k); }
  return { kinds: SONG_KINDS.filter(k => ks.has(k)), grown: SONG_KINDS.filter(k => grown.has(k)), tune: stageOf(petLevel(S.pet.xp)) >= 3 };
}
/* Every note of one playing: { at (seconds), k (who), m (midi), echo }. */
function songPlan(who) {
  const ev = [];
  for (let bar = 0; bar < SONG_BARS; bar++) {
    for (const k of who.kinds) for (const [s, m] of songLine(k, bar)) { const at = (bar * 8 + s) * SONG_STEP; ev.push({ at, k, m }); if (who.grown.includes(k) && k !== 'stone') ev.push({ at: at + SONG_STEP * 0.5, k, m: m + 12, echo: true }); }
    if (who.tune) SONG_TUNE[bar].forEach((m, s) => { if (m) ev.push({ at: (bar * 8 + s) * SONG_STEP, k: 'kin', m }); });
  }
  return ev.sort((a, b) => a.at - b.at);
}
function startSong(asked) {
  const H = home, who = songSingers(); if (!who.kinds.length && !who.tune) { if (asked) toast('Nobody is home to sing.'); return false; }
  H.song = { t: 0, ev: songPlan(who), i: 0, who }; H.songT = SONG_EVERY;
  S.j.songs = (S.j.songs || 0) + 1;
  if (asked) toast(who.kinds.length === SONG_KINDS.length ? 'The whole nest sings, every line of the song.' : 'The nest sings ' + who.kinds.length + ' of the song\'s 6 lines. Hatch other kinds to hear more.', 3600);
  return true;
}
function songCanHear() { return !!(S.sound && AC && AC.state === 'running'); }   // on its own, the song waits for sound that can be heard
function stopSong() { home.song = null; }
/* Called every frame at the nest: starts the song when its time comes, and plays each note as it falls due. */
function songTick(dt) {
  const H = home;
  if (!H.song) {
    if (scene !== 'home' || S.pet.asleep || document.hidden || !ui.sheet.hidden || H.copy || H.boxT > 0 || !songCanHear()) return;
    H.songT = (H.songT === undefined ? SONG_FIRST : H.songT) - dt; if (H.songT <= 0) startSong(false); return;
  }
  const s = H.song; if (scene !== 'home' || S.pet.asleep) { H.song = null; return; }
  s.t += dt; const live = S.sound && AC && AC.state === 'running' && !document.hidden;
  while (s.i < s.ev.length && s.ev[s.i].at <= s.t) {
    const e = s.ev[s.i++], v = SONG_VOICE[e.k];
    if (live) try { if (e.k === 'stone') tone(90, v[1], 'sine', v[2], 0, 48); else tone(midiHz(e.m), v[1], v[0], e.echo ? v[2] * 0.35 : v[2]); } catch (x) { }
    if (!e.echo) songBob(e.k);
  }
  if (s.t > SONG_BARS * 8 * SONG_STEP + 1) H.song = null;
}
/* A singer bobs and sends up a little note. */
function songBob(k) {
  const H = home;
  if (k === 'kin') { if (!H.pa.squash) H.pa.squash = 0.05; if (playR.f() < 0.5) songNote(H.cx + prnd(-20, 20), H.gy - H.petS * 1.1, 48); return; }
  for (const f of H.lits) if (!f.room && kindsOf(f.l).includes(k)) { f.squash = Math.max(f.squash || 0, 0.07); if (playR.f() < 0.6) songNote(f.x, f.y - H.baseS * 0.5, KINDS[k].hue[0]); }
}
function songNote(x, y, h) { parts.push({ x, y, vx: prnd(-12, 12), vy: -45, g: 0, life: 0, max: 1.4, kind: 'note', h, size: 20 }); }
/* The card in Littles. */
function songCard() {
  const n = songSingers().kinds.length;
  return '<h3>The nest\'s song · ' + n + ' of 6 lines</h3><div class="list"><button class="card" data-do="song"><canvas data-ic="kind:' + (songSingers().kinds[0] || 'glow') + '" data-size="48"></canvas><span class="tx"><strong>Sing the nest\'s song</strong><small>Each kind of little at home hums its own line. A grown-up little adds an echo, and a Mythic Glimmerkin the tune.</small></span></button></div>';
}
