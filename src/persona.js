/* ===== Personalities: every little is someone (4.3.8) ===== */
/* Each little has one of eight personalities and a favourite world type, both rolled from its seed with numbers of
   their own, so nothing new is saved and every little ever hatched has one at once. A personality shows in what the
   little says when tapped, on its sheet, on coming home from a quest, and now and then in a squabble at the nest that
   the player settles by stroking both. None of it changes quests or balance. */
const PERSONAS = {
  bold: { name: 'Bold', text: 'Charges in first and asks questions afterwards.',
    tap: ['Point me at the nearest gloom.', 'I was not scared. Not even a bit.', 'Is it time for a quest yet?', 'I could carry a boulder. A small one.'],
    home: ['{n} wants it known that {n} went first.', '{n} is already asking where you are going next.', '{n} says the glooms were lucky it was being gentle.'] },
  shy: { name: 'Shy', text: 'Hides behind its friends, and is braver than it looks.',
    tap: ['Oh! Hello. You made me jump.', '…', 'Could I sit behind you for a bit?', 'I like it when it is quiet.'],
    home: ['{n} stayed close to {p} the whole way, and is very proud of itself.', '{n} hides behind the others, beaming.', '{n} whispers that it was not too scary, really.'] },
  peckish: { name: 'Peckish', text: 'Thinks about berries most of the time.',
    tap: ['Is that a berry in your pocket?', 'I could eat a whole bush.', 'Lunch? Is it lunch?', 'Every berry is my favourite berry.'],
    home: ['{n} is asking what is for tea.', '{n} has been sniffing the pantry since the portal closed.', '{n} counted every berry on the way home. Twice.'] },
  dreamy: { name: 'Dreamy', text: 'Stares at clouds and forgets what it was doing.',
    tap: ['That cloud looks like {p}.', 'Hm? Sorry, I was miles away.', 'Do stars get sleepy too?', 'I had a dream about a pebble that could sing.'],
    home: ['{n} is still staring at the sky where the portal was.', '{n} wandered off twice and came back with a feather.', '{n} says the world was like a dream. It says that every time.'] },
  bossy: { name: 'Bossy', text: 'Has opinions about how everyone should do things.',
    tap: ['You are holding me wrong.', 'Somebody needs to organise this nest.', 'I will be in charge of the berries.', 'Left a bit. No, my left.'],
    home: ['{n} has notes on how the quest could have gone better.', '{n} is telling everyone where they went wrong.', '{n} would like it noted that it was right about the portal.'] },
  cheeky: { name: 'Cheeky', text: 'Pokes, giggles and gets away with it.',
    tap: ['Boop!', 'I did not do it. Whatever it was.', 'Hee hee.', 'Bet you cannot catch me.'],
    home: ['{n} hid a pebble in {p}\'s fur on the way home.', '{n} pulled faces at the glooms, and giggles about it still.', '{n} raced everyone to the portal, and cheated.'] },
  tidy: { name: 'Tidy', text: 'Cannot bear a crumb out of place.',
    tap: ['Mind the crumbs, please.', 'Everything in its place.', 'I have been dusting the perches.', 'Your fur is a bit untidy. Shall I?'],
    home: ['{n} is picking bits of the world off everyone.', '{n} would like everyone to wipe their feet.', '{n} lined up the berries by colour on the way home.'] },
  soft: { name: 'Soft', text: 'Hugs first, always.',
    tap: ['Hug?', 'I missed you. You were gone ages.', 'You are my favourite. Do not tell the others.', 'Everyone is lovely today.'],
    home: ['{n} hugs everyone who stayed behind.', '{n} is so glad to be home it has gone pink.', '{n} says the best bit was being together.'] }
};
const PERSONA_IDS = Object.keys(PERSONAS);
/* Pairs who rub each other up the wrong way. Two bossy littles squabble too. */
const CLASH = [['bossy', 'cheeky'], ['tidy', 'peckish'], ['bold', 'dreamy'], ['bossy', 'bossy'], ['tidy', 'cheeky'], ['bossy', 'shy']];
const SQUABBLES = ['who gets the sunny perch', 'the last berry', 'whose turn it is to be first', 'a shiny pebble', 'who is the best at tricks', 'where the moss should go'];
function personaR(l) { return RNG(((l.seed || 1) * 7 + 13) % 2147483646 + 1); }
function persona(l) { return PERSONA_IDS[Math.floor(personaR(l).f() * PERSONA_IDS.length)]; }
function favWorld(l) { const r = personaR(l); r.f(); return BIOMES[Math.floor(r.f() * BIOMES.length)].id; }
const clashes = (a, b) => CLASH.some(([x, y]) => (persona(a) === x && persona(b) === y) || (persona(a) === y && persona(b) === x));
const fillLine = (s, l) => s.replace(/\{n\}/g, l.name).replace(/\{p\}/g, S.pet.name);
const speciesOf = l => l.kind2 ? 'twin ' + KINDS[l.kind].label + ' and ' + KINDS[l.kind2].label + ' little' : rareName(l);
function personaWord(l) { return PERSONAS[persona(l)].name.toLowerCase(); }

/* One tap on a little: its name, who it is, and something it says. */
function tapLine(l) {
  const P = PERSONAS[persona(l)], say = fillLine(P.tap[Math.floor(Math.random() * P.tap.length)], l);
  return l.name + ', a ' + personaWord(l) + ' ' + speciesOf(l) + ': "' + say + '" Tap twice for a trick.';
}
/* Its sheet: who it is, where it loves to go, and who it squabbles with. */
function personaSection(l) {
  const p = persona(l), P = PERSONAS[p], fw = BIOMES.find(b => b.id === favWorld(l));
  const foes = [...new Set(CLASH.filter(c => c.includes(p)).map(c => c[0] === p ? c[1] : c[0]))].map(k => PERSONAS[k].name.toLowerCase());
  return '<h3>Personality</h3><p class="dim"><b>' + P.name + '.</b> ' + esc(P.text) + ' Loves ' + esc(fw.name) + ' best of all worlds.' + (foes.length ? ' Squabbles with ' + (foes.length > 1 ? foes.slice(0, -1).join(', ') + ' and ' + foes[foes.length - 1] : foes[0]) + ' littles.' : ' Gets on with everyone.') + '</p>';
}
/* Coming home: one of the party has something to say, and a little back from its favourite world says so. */
function personaAfter(ids, biome) {
  const ls = ids.map(petById).filter(Boolean); if (!ls.length) return [];
  const fan = ls.find(l => favWorld(l) === biome), BN = (BIOMES.find(b => b.id === biome) || {}).name;
  if (fan) return [fan.name + ' loved ' + BN + '. It is its favourite world of all.'];
  const l = ls[Math.floor(Math.random() * ls.length)], P = PERSONAS[persona(l)];
  return [fillLine(P.home[Math.floor(Math.random() * P.home.length)], l)];
}

/* ---------- squabbles ---------- */
// About every other day, two littles at the nest whose personalities clash fall out over something small. A grey
// cloud hangs over each until the player strokes it. When both have been stroked they make up: hearts, 2 experience
// each, and it counts as a quest together towards their friendship. `S.squab` keeps today's squabble.
const SQUAB_IDLE = 20, SQUAB_XP = 2;
function squabToday() { const s = S.squab; return s && s.day === localDay() ? s : null; }
function huffy(id) { const s = squabToday(); return !!s && !s.made && (s.a === id || s.b === id) && !s.ok.includes(id); }
function squabDay() { const d = localDay(); return ((d * 2654435761 + (S.nestSeed || S.pet.seed || 1)) >>> 0) % 2 === 0; }
function squabPair() {
  const fs = home.lits.filter(f => !f.room && !(S.offer && S.offer.id === f.l.id));
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) if (clashes(fs[i].l, fs[j].l)) return [fs[i].l, fs[j].l];
  return null;
}
function startSquabble(force) {
  if (squabToday() && !force) return false; const p = squabPair(); if (!p) return false;
  const [a, b] = p, what = SQUABBLES[Math.floor(Math.random() * SQUABBLES.length)];
  S.squab = { day: localDay(), a: a.id, b: b.id, ok: [], what }; save(); sfx('no');
  toast(a.name + ' and ' + b.name + ' are squabbling over ' + what + '. Stroke them both to make up.', 5200); return true;
}
function personaTick(dt) {
  const H = home; if (squabToday() || !squabDay() || lifeBusy() || H.life) return;
  H.squabT = (H.squabT || 0) + dt; if (H.squabT < SQUAB_IDLE) return; H.squabT = 0; startSquabble();
}
function makeUp(id) {
  const s = squabToday(); if (!s || s.made || !huffy(id)) return; s.ok.push(id); const l = petById(id), f = litOf(id);
  if (f) burst(f.x, f.y - home.baseS * 0.5, 6, 220, { v: 60, size: 3 });
  if (s.ok.length < 2) { toast(l.name + ' feels better. Now the other one.', 2400); save(); return; }
  s.made = true; const a = petById(s.a), b = petById(s.b);
  for (const x of [a, b]) if (x) { x.xp = (x.xp || 0) + SQUAB_XP; credit(x, 'p', SQUAB_XP); }
  if (a && b) { const k = pairKey(a.id, b.id), was = S.friends[k] || 0; S.friends[k] = was + 1; }
  S.j.madeUp = (S.j.madeUp || 0) + 1;
  for (const x of [s.a, s.b]) { const g = litOf(x); if (g) { g.moodT = 1.4; g.squash = 0.15; burst(g.x, g.y - home.baseS * 0.45, 10, 340, { kind: 'heart', v: 90, size: 4, life: 1 }); } }
  sfx('purr'); save(); toast((a ? a.name : 'One') + ' and ' + (b ? b.name : 'the other') + ' have made up, and are a little closer for it.', 4200);
}
/* The grey cloud over a little in a huff. */
function drawHuff(c, x, y, s) {
  c.save(); c.globalAlpha = 0.85; c.fillStyle = '#7d8597';
  const cy = y - s * 1.25 + Math.sin(T * 3) * s * 0.04;
  for (const [dx, r] of [[-0.18, 0.16], [0, 0.21], [0.19, 0.15]]) { c.beginPath(); c.arc(x + dx * s, cy, r * s, 0, TAU); c.fill(); }
  c.strokeStyle = '#ffe07a'; c.lineWidth = Math.max(1.5, s * 0.05); c.beginPath(); c.moveTo(x + s * 0.02, cy + s * 0.14); c.lineTo(x - s * 0.06, cy + s * 0.3); c.lineTo(x + s * 0.04, cy + s * 0.3); c.lineTo(x - s * 0.04, cy + s * 0.46); c.stroke();
  c.restore();
}
