/* ===== The sticker book (4.4.34): a sticker for each thing done across the game, some of them hidden ===== */
// Every sticker is worked out from what the save already counts, so an older save finds the stickers it has earned
// the first time it looks. A sticker, once earned, is kept with the day it came (S.stickers). Every tenth sticker fills
// a page, worth STICKER_PAGE stardust, collected from the sticker page. Stickers are checked as the journal opens, so
// nothing changes behind the player's back mid-play.
const STICKER_PAGE = 25;
const sCount = o => Object.keys(o || {}).length;
const sPlays = () => Object.values(S.j.games || {}).reduce((a, g) => a + (g.n || 0), 0);
const sLittles = () => S.littles.concat(S.burrow ? S.burrow.littles : []);
const sTricks = () => Object.keys(S.pet.tricks || {}).filter(k => (S.pet.tricks[k] || 0) >= learnAt(k)).length;
// [id, icon, name, how it is earned, test, flags]: `hidden` shows only once earned, `hosted` only on the hosted site
const STICKER_PAGES = [
  ['Your Glimmerkin', [
    ['wish', 'kin', 'Wish granted', 'Grant a wish', () => (S.j.wishes || 0) >= 1],
    ['wish25', 'kin', 'Wish maker', 'Grant 25 wishes', () => (S.j.wishes || 0) >= 25],
    ['fledge', 'kin', 'Fledgling', 'Grow into a Fledgling', () => stageOf(petLevel(S.pet.xp)) >= 1 || S.gen > 1],
    ['mythic', 'kin', 'Mythic', 'Become a Mythic', () => !!S.pet.form || S.elders.some(e => e.form)],
    ['forms3', 'kin', 'Three forms', 'Have three Mythic forms in the family', () => familyForms().size >= 3],
    ['crest', 'kin', 'The crest', 'Earn the six-form crest', () => !!S.crest],
    ['trick', 'paw', 'Clever', 'Teach a trick for good', () => sTricks() >= 1],
    ['tricks4', 'paw', 'Show-off', 'Teach four tricks for good', () => sTricks() >= 4],
    ['catch', 'berry:bloom', 'Good catch', 'Catch 10 berries in a row', () => (S.j.catchBest || 0) >= 10],
    ['star', 'thing:star', 'Starfruit', 'Feed a starfruit', () => (S.j.star || 0) >= 1],
    ['dress', 'thing:wear:scarf', 'Dressing up', 'Have five things in the wardrobe', () => (S.wardrobe || []).length >= 5],
    ['boop', 'kin', 'Boop', 'A hidden sticker', () => !!(S.j.touch && S.j.touch.boop), { hidden: 1 }],
    ['gen2', 'heir', 'A new generation', 'A hidden sticker', () => S.gen > 1, { hidden: 1 }]
  ]],
  ['Littles', [
    ['kinds', 'kind:glow', 'Every kind', 'Meet all six kinds of little', () => Object.keys(KINDS).every(k => S.j.kinds[k])],
    ['eight', 'paw', 'A full nest', 'Have eight littles at home', () => homeLittles().length >= 8],
    ['twin', 'thing:egg:twin', 'Twins', 'Hatch a twin', () => (S.j.twins || 0) >= 1],
    ['friends', 'heart:1', 'Best friends', 'Two littles become friends', () => Object.values(S.friends || {}).some(n => n >= FRIENDS_AT)],
    ['fegg', 'egg:330', 'Friends\' egg', 'Friends leave an egg', () => (S.j.feggs || 0) >= 1],
    ['grown', 'paw', 'All grown up', 'A little grows up', () => sLittles().some(l => littleLevel(l.xp || 0) >= GROWN_AT)],
    ['rare', 'kind:tide', 'A hidden little', 'Hatch a rare little', () => Object.keys(S.j.book || {}).some(k => !k.endsWith(':'))],
    ['away', 'thing:map', 'Off exploring', 'A little sets off on an adventure', () => (S.j.away || 0) >= 1],
    ['game', 'game:swap', 'Let\'s play', 'Play a little game', () => sPlays() >= 1],
    ['games50', 'game:swap', 'Games galore', 'Play 50 little games', () => sPlays() >= 50],
    ['madeup', 'heart:1', 'Friends again', 'A hidden sticker', () => (S.j.madeUp || 0) >= 1, { hidden: 1 }]
  ]],
  ['Quests', [
    ['q1', 'portal', 'First quest', 'Finish a quest', () => S.quests >= 1],
    ['q10', 'portal', 'Ten quests', 'Finish 10 quests', () => S.quests >= 10],
    ['q50', 'portal', 'Fifty quests', 'Finish 50 quests', () => S.quests >= 50],
    ['q100', 'portal', 'A hundred quests', 'Finish 100 quests', () => S.quests >= 100],
    ['biomes', 'biome:cloudspire', 'Every world', 'Visit all six world types', () => BIOMES.every(b => S.j.biomes[b.id])],
    ['rarep', 'thing:map', 'Behind the stars', 'Go through a rare portal', () => (S.j.rare || 0) >= 1],
    ['boss', 'gloom:5:4:boss', 'Boss beaten', 'Beat a boss gloom', () => !!(S.j.glooms && S.j.glooms.boss) || !!S.j.calmedBoss],
    ['journey', 'thing:map', 'Journey\'s end', 'Open every region of the journey', () => S.reg.i >= BIOMES.length],
    ['today7', 'biome:cloudspire', 'Every day', 'Finish today\'s world on 7 days', () => (S.j.days || 0) >= 7],
    ['vault', 'thing:tool:key', 'Vault opened', 'Open a treasure vault', () => (S.j.vaults || 0) >= 1],
    ['puzzle', 'thing:tool:key', 'Puzzled out', 'Work out a two-step puzzle', () => (S.j.puzzles || 0) >= 1],
    ['locked', 'thing:tool:key', 'Unlocked', 'Finish a locked world', () => (S.j.locked || 0) >= 1],
    ['trial', 'trial:rune', 'Trial won', 'Win a trial', () => ((S.j.trials || {}).won || 0) >= 1],
    ['trial10', 'trial:rune', 'Ten trials', 'Win 10 trials', () => ((S.j.trials || {}).won || 0) >= 10],
    ['lost', 'paw', 'Found you', 'Bring a lost little home', () => (S.j.lostHome || 0) >= 1],
    ['calm', 'gloom:0:2', 'Calm now', 'Calm a gloom', () => (S.j.calmed || 0) >= 1],
    ['bonus', 'secret', 'Secret door', 'Step through a secret door', () => sCount(S.j.bonus) >= 1],
    ['bonusall', 'secret', 'Every bonus world', 'Visit every bonus world', () => Object.keys(BONUS).every(id => (S.j.bonus || {})[id])],
    ['road3', 'thing:map', 'On the road', 'Walk 3 worlds of the long road in one go', () => (S.road && S.road.best || 0) >= 3],
    ['road6', 'thing:map', 'Far from home', 'A hidden sticker', () => (S.road && S.road.best || 0) >= 6, { hidden: 1 }]
  ]],
  ['Home, garden and village', [
    ['bloom', 'flower:bloom', 'First flower', 'Grow a flower in the garden', () => (S.j.flowers || 0) >= 1],
    ['bloom50', 'flower:bloom', 'Green fingers', 'Grow 50 flowers', () => (S.j.flowers || 0) >= 50],
    ['cross', 'flower:bloom', 'A cross', 'Make a crossed seed', () => (S.j.crossed || 0) >= 1],
    ['hide', 'secret', 'Hidden place', 'Find a hidden place in the garden', () => !!S.garden && hidesFoundAll() >= 1],
    ['build', 'build:' + BUILD_IDS[0], 'Builder', 'Finish a big build', () => BUILD_IDS.some(built)],
    ['decor', 'thing:map', 'A full set', 'Hang a full set of decorations', () => BIOMES.some(b => fullSet(b.id))],
    ['village', 'elder:0', 'Glimmer village', 'Open Glimmer village', () => S.elders.length >= 1],
    ['fair', 'present', 'Fair day', 'Go to the Saturday fair', () => (S.j.fairs || 0) >= 1],
    ['req', 'board', 'Helping hand', 'Fill a request', () => (S.j.requests || 0) >= 1],
    ['req25', 'board', 'Good neighbour', 'Fill 25 requests', () => (S.j.requests || 0) >= 25],
    ['picnic', 'berry:ember', 'Picnic', 'Take a picnic on a quest', () => (S.j.picnics || 0) >= 1],
    ['pic', 'paw', 'Say cheese', 'Take a picture', () => (S.pics || []).length >= 1],
    ['sky', 'kind:glow', 'In the stars', 'Keep a constellation', () => (S.sky || []).length >= 1],
    ['gift', 'present', 'December gift', 'Open a December gift', () => (S.j.gifts || 0) >= 1],
    ['dive', 'kind:tide', 'Splash', 'A hidden sticker', () => (S.j.dives || 0) >= 1, { hidden: 1 }],
    ['nbsend', 'present', 'Sent with love', 'Send a neighbour a gift', () => (S.j.sent || 0) >= 1, { hosted: 1 }],
    ['sleep', 'present', 'Sleepover', 'Have a sleepover with a neighbour', () => (S.j.sleeps || 0) >= 1, { hosted: 1 }]
  ]]
];
const STICKERS = STICKER_PAGES.flatMap(([, l]) => l).filter(s => !(s[5] && s[5].hosted) || HOSTED);
const stickerHas = id => !!(S.stickers && S.stickers[id]);
function stickerTest(s) { try { return !!s[4](); } catch (e) { return false; } }
/* Earn any sticker due, quietly: called as the journal opens. Returns the ids newly earned, which the journal
   names as new until it is opened again. */
let stickerFresh = [];
function stickerCheck() {
  if (!S || !S.stickers) return [];
  const due = STICKERS.filter(s => !S.stickers[s[0]] && stickerTest(s)); stickerFresh = due.map(s => s[0]);
  if (due.length) { const day = localDay(); due.forEach(s => { S.stickers[s[0]] = day; }); save(); }
  return stickerFresh;
}
/* Full pages not yet paid for: collected with a button on the sticker page. */
const stickerOwed = () => Math.max(0, Math.floor(sCount(S.stickers) / 10) - (S.stickerPages || 0));
function stickerCollect() {
  const n = stickerOwed(); if (!n) return; const dust = n * STICKER_PAGE;
  S.stickerPages = (S.stickerPages || 0) + n; S.dust += dust; const up = gainXp(dust); sfx('grow'); save(); updateHud();
  toast((n > 1 ? n + ' full pages: ' : 'A full page: ') + dust + ' stardust.' + (up ? ' ' + up : ''), 3600); openJournal('stickers');
}
/* The journal's page: each group of stickers, earned ones bright, the rest greyed with how to earn them. */
function stickerJournal() {
  const n = STICKERS.filter(s => stickerHas(s[0])).length;
  const fresh = stickerFresh.map(id => STICKERS.find(s => s[0] === id)).filter(Boolean), owed = stickerOwed();
  return '<h3>Stickers · ' + n + ' of ' + STICKERS.length + '</h3><p class="dim">A sticker for each thing done. Every ten fill a page, worth ' + STICKER_PAGE + ' stardust. Hidden stickers show once found.</p>' +
    (fresh.length ? '<p><b>New:</b> ' + esc(fresh.map(s => s[2]).join(', ')) + '.</p>' : '') +
    (owed ? '<div class="btns" style="position:static"><button class="btn main" data-do="stkpay">Collect ' + owed * STICKER_PAGE + ' stardust for ' + (owed > 1 ? owed + ' full pages' : 'a full page') + '</button></div>' : '') +
    STICKER_PAGES.map(([title, l]) => { const ls = l.filter(s => STICKERS.includes(s)); return '<h3>' + esc(title) + '</h3><div class="grid">' + ls.map(s => { const got = stickerHas(s[0]), hid = s[5] && s[5].hidden && !got;
      return '<div class="cell' + (got ? ' on' : ' unk') + (stickerFresh.includes(s[0]) ? ' new' : '') + '"><canvas data-ic="' + s[1] + '" data-size="40"></canvas><span>' + (hid ? '?' : esc(s[2])) + '</span><small>' + esc(hid ? 'A hidden sticker' : s[3]) + '</small></div>'; }).join('') + '</div>'; }).join('');
}
