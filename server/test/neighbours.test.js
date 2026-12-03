import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { browser, DATABASE_URL, freshApp, join, sampleSave } from './helpers.js';
import { morningAfter, heartsFor } from '../dist/routes/neighbours.js';

const skip = DATABASE_URL ? false : 'DATABASE_URL is not set';
let app, db, clock, close;
before(async () => { if (!skip) ({ app, db, clock, close } = await freshApp()); });
after(async () => { if (close) await close(); });

const withNest = (name) => ({ ...sampleSave(name), littles: [{ id: 'l1', kind: 'ember', name: 'Pip', seed: 7, xp: 99, rare: 'frost', path: 'adv', secret: 'x' }], pantry: { ember: 9 }, dust: 999 });

/** Three days of waves from a to b's username: two hearts, enough for a sleepover. */
async function closeBy(a, username, days = 3) {
  for (let i = 0; i < days; i++) { await a.post('/api/marks', { to: username, kind: 'wave' }); clock.t += 86_400_000; }
}

test('neighbours need a session', { skip }, async () => {
  const b = browser(app);
  for (const [m, url] of [['get', '/api/neighbours'], ['post', '/api/neighbours'], ['post', '/api/neighbours/accept'], ['post', '/api/neighbours/remove'], ['get', '/api/neighbours/nest?username=x'], ['post', '/api/gifts'], ['post', '/api/gifts/open'], ['post', '/api/neighbours/code'], ['post', '/api/marks'], ['post', '/api/marks/seen'], ['post', '/api/sleepovers'], ['post', '/api/sleepovers/accept'], ['post', '/api/sleepovers/cancel'], ['post', '/api/sleepovers/home'], ['post', '/api/neighbours/wants']]) {
    assert.equal((await b[m](url, m === 'get' ? undefined : {})).statusCode, 401, url);
  }
});

test('a code, asking, saying yes, visiting and gifts', { skip }, async () => {
  const ann = await join(app, db, 'annfox', { save: withNest('Nimbu') });
  const bo = await join(app, db, 'bobadger', { save: withNest('Tuft') });
  const cy = await join(app, db, 'cyowl');

  const a0 = (await ann.get('/api/neighbours')).json();
  assert.match(a0.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.deepEqual(a0.neighbours, []);
  assert.equal((await ann.get('/api/neighbours')).json().code, a0.code, 'the code stays the same');

  // codes are tidied, and wrong ones say why
  assert.equal((await bo.post('/api/neighbours', { code: 'nope' })).json().error, 'bad_code');
  assert.equal((await bo.post('/api/neighbours', { code: 'ZZZZ-ZZZZ' })).json().error, 'no_such_code');
  assert.equal((await ann.post('/api/neighbours', { code: a0.code })).json().error, 'own_code');

  // Bo types Ann's code in lower case with a space: Bo has asked, Ann sees the ask; nothing to visit yet
  const b1 = (await bo.post('/api/neighbours', { code: ' ' + a0.code.toLowerCase().replace('-', ' ') })).json();
  assert.deepEqual(b1.neighbours, [{ username: 'annfox', creature: null, form: null, mutual: false, gifted: false, marked: null, pet: null, wants: [], days: 0, hearts: 0 }]);
  assert.deepEqual((await ann.get('/api/neighbours')).json().asks, [{ username: 'bobadger' }]);
  assert.equal((await bo.get('/api/neighbours/nest?username=annfox')).json().error, 'not_neighbours');
  assert.equal((await bo.post('/api/gifts', { to: 'annfox', item: 'ember' })).json().error, 'not_neighbours');

  // Ann says yes
  assert.equal((await ann.post('/api/neighbours/accept', { username: 'cyowl' })).json().error, 'no_ask');
  const a1 = (await ann.post('/api/neighbours/accept', { username: 'BoBadger' })).json();
  assert.deepEqual(a1.asks, []);
  assert.deepEqual(a1.neighbours.map(({ pet, wants, days, hearts, ...n }) => n), [{ username: 'bobadger', creature: 'Tuft', form: 'Hatchling', mutual: true, gifted: false, marked: null }]);
  assert.equal(a1.neighbours[0].pet.name, 'Tuft', 'their creature, to draw at the fair and dropping by');
  assert.deepEqual(Object.keys(a1.neighbours[0].pet).filter((k) => !['name', 'seed', 'xp', 'diet', 'marks', 'form', 'wear', 'hue0', 'asleep'].includes(k)), []);

  // visiting shows the creature and littles, and nothing else from the save
  const visit = (await bo.get('/api/neighbours/nest?username=annfox')).json();
  assert.equal(visit.username, 'annfox');
  assert.equal(visit.nest.pet.name, 'Nimbu');
  assert.deepEqual(visit.nest.littles[0], { name: 'Pip', kind: 'ember', seed: 7, xp: 99, rare: 'frost', path: 'adv' });
  for (const k of ['pantry', 'dust', 'savedAt', 'createdAt']) assert.equal(k in visit.nest, false, k);
  assert.equal(JSON.stringify(visit).includes('secret'), false);
  assert.equal((await ann.get('/api/neighbours/nest?username=cyowl')).json().error, 'not_neighbours');

  // one gift a day each way
  assert.equal((await bo.post('/api/gifts', { to: 'annfox', item: 'diamonds' })).json().error, 'bad_gift');
  const g = await bo.post('/api/gifts', { to: 'annfox', item: 'bloom' });
  assert.equal(g.statusCode, 200);
  assert.equal(g.json().neighbours[0].gifted, true);
  assert.equal((await bo.post('/api/gifts', { to: 'annfox', item: 'tide' })).json().error, 'already_gifted');
  assert.deepEqual((await ann.get('/api/neighbours')).json().gifts.map((x) => [x.from, x.item]), [['bobadger', 'bloom']]);
  const opened = (await ann.post('/api/gifts/open')).json();
  assert.deepEqual(opened.gifts.map((x) => [x.from, x.item]), [['bobadger', 'bloom']]);
  assert.deepEqual((await ann.post('/api/gifts/open')).json().gifts, [], 'a gift opens once');
  clock.t += 86_400_000;
  assert.equal((await bo.post('/api/gifts', { to: 'annfox', item: 'tide' })).statusCode, 200, 'another the next day');

  // removing ends it both ways
  const r = (await ann.post('/api/neighbours/remove', { username: 'bobadger' })).json();
  assert.deepEqual(r.neighbours, []);
  assert.deepEqual((await bo.get('/api/neighbours')).json().neighbours, []);
  assert.equal((await bo.get('/api/neighbours/nest?username=annfox')).json().error, 'not_neighbours');

  // a player with no save yet has no nest to visit
  await cy.post('/api/neighbours', { code: a0.code });
  await ann.post('/api/neighbours/accept', { username: 'cyowl' });
  assert.equal((await ann.get('/api/neighbours/nest?username=cyowl')).json().error, 'no_nest');
});

test('at most 24 neighbours', { skip }, async () => {
  const hub = await join(app, db, 'hubhare');
  const hubCode = (await hub.get('/api/neighbours')).json().code;
  for (let i = 0; i < 24; i++) {
    const p = await join(app, db, 'pal' + i);
    const code = (await p.get('/api/neighbours')).json().code;
    assert.equal((await hub.post('/api/neighbours', { code })).statusCode, 200);
  }
  const extra = await join(app, db, 'palextra');
  const res = await hub.post('/api/neighbours', { code: (await extra.get('/api/neighbours')).json().code });
  assert.equal(res.statusCode, 409);
  assert.equal(res.json().error, 'too_many');
  assert.ok(res.json().message);
  assert.equal((await extra.post('/api/neighbours', { code: hubCode })).statusCode, 200, 'asking someone with a full list is fine');
  assert.equal((await hub.post('/api/neighbours/accept', { username: 'palextra' })).json().error, 'too_many');
});

test('an account removed takes its neighbours and gifts with it', { skip }, async () => {
  const x = await join(app, db, 'xenomoth', { save: withNest('Xen') });
  const y = await join(app, db, 'yewvole', { save: withNest('Yew') });
  await y.post('/api/neighbours', { code: (await x.get('/api/neighbours')).json().code });
  await x.post('/api/neighbours/accept', { username: 'yewvole' });
  await y.post('/api/gifts', { to: 'xenomoth', item: 'glow' });
  await db.query("DELETE FROM accounts WHERE username = 'yewvole'");
  assert.deepEqual((await x.get('/api/neighbours')).json().neighbours, []);
  assert.deepEqual((await x.get('/api/neighbours')).json().gifts, []);
});

test('a new code stops the old one, and neighbours stay', { skip }, async () => {
  const p = await join(app, db, 'pinefinch', { save: withNest('Pine') });
  const q = await join(app, db, 'quillmole');
  const r = await join(app, db, 'reedlark');
  const old = (await p.get('/api/neighbours')).json().code;
  await q.post('/api/neighbours', { code: old });
  await p.post('/api/neighbours/accept', { username: 'quillmole' });
  const fresh = (await p.post('/api/neighbours/code')).json();
  assert.notEqual(fresh.code, old);
  assert.match(fresh.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal((await p.get('/api/neighbours')).json().code, fresh.code, 'the new code is kept');
  assert.equal((await r.post('/api/neighbours', { code: old })).json().error, 'no_such_code', 'the old code no longer works');
  assert.equal((await r.post('/api/neighbours', { code: fresh.code })).statusCode, 200, 'the new one does');
  assert.deepEqual(fresh.neighbours.map((n) => [n.username, n.mutual]), [['quillmole', true]]);
  assert.equal((await p.post('/api/neighbours/code', {})).statusCode, 200);
  assert.equal((await browser(app).post('/api/neighbours/code', {})).statusCode, 401);
});

test('no thanks stops the same player asking again, until they are asked', { skip }, async () => {
  const s = await join(app, db, 'sedgewren');
  const t = await join(app, db, 'tansyhare');
  const sCode = (await s.get('/api/neighbours')).json().code;
  const tCode = (await t.get('/api/neighbours')).json().code;
  await t.post('/api/neighbours', { code: sCode });
  assert.deepEqual((await s.post('/api/neighbours/remove', { username: 'tansyhare' })).json().asks, []);
  const again = await t.post('/api/neighbours', { code: sCode });
  assert.equal(again.statusCode, 403);
  assert.equal(again.json().error, 'said_no');
  assert.ok(again.json().message);
  assert.deepEqual((await s.get('/api/neighbours')).json().asks, [], 'no ask arrives');
  // the player who said no can still ask, and that lifts it
  await s.post('/api/neighbours', { code: tCode });
  await t.post('/api/neighbours/accept', { username: 'sedgewren' });
  assert.equal((await s.get('/api/neighbours')).json().neighbours[0].mutual, true);
  // removing a neighbour (not saying no to an ask) does not stop them asking again
  await s.post('/api/neighbours/remove', { username: 'tansyhare' });
  assert.equal((await t.post('/api/neighbours', { code: sCode })).statusCode, 200);
});

test('marks: one a day, waiting until seen, and thank-yous for gifts', { skip }, async () => {
  const u = await join(app, db, 'umberfox', { save: withNest('Umber') });
  const v = await join(app, db, 'violetowl', { save: withNest('Violet') });
  const w = await join(app, db, 'willowbat');
  await v.post('/api/neighbours', { code: (await u.get('/api/neighbours')).json().code });
  assert.equal((await v.post('/api/marks', { to: 'umberfox', kind: 'heart' })).json().error, 'not_neighbours', 'not until they say yes');
  await u.post('/api/neighbours/accept', { username: 'violetowl' });
  assert.equal((await v.post('/api/marks', { to: 'umberfox', kind: 'kiss' })).json().error, 'bad_mark');
  assert.equal((await w.post('/api/marks', { to: 'umberfox', kind: 'wave' })).json().error, 'not_neighbours');

  const left = await v.post('/api/marks', { to: 'umberfox', kind: 'heart' });
  assert.equal(left.statusCode, 200);
  assert.equal(left.json().neighbours[0].marked, 'heart');
  const again = await v.post('/api/marks', { to: 'umberfox', kind: 'wave' });
  assert.equal(again.statusCode, 409);
  assert.equal(again.json().error, 'already_marked');

  // Umber sees it, with Violet's creature to draw and nothing else from the save
  const seen = (await u.get('/api/neighbours')).json();
  assert.equal(seen.news.length, 1);
  const m = seen.news[0];
  assert.deepEqual([m.from, m.kind, m.item, m.creature], ['violetowl', 'heart', null, 'Violet']);
  assert.equal(m.pet.name, 'Violet');
  assert.equal(JSON.stringify(m).includes('pantry'), false);
  assert.equal(typeof m.at, 'number');
  assert.equal(seen.neighbours[0].marked, null, 'Umber has left nothing yet');

  // waving back is Umber's mark for the day
  assert.equal((await u.post('/api/marks', { to: 'violetowl', kind: 'wave' })).json().neighbours[0].marked, 'wave');
  assert.deepEqual((await u.post('/api/marks/seen')).json().news, []);
  assert.deepEqual((await u.get('/api/neighbours')).json().news, [], 'seen marks do not come back');

  // a new day, a new mark
  clock.t += 86_400_000;
  assert.equal((await v.post('/api/marks', { to: 'umberfox', kind: 'flower' })).statusCode, 200);
  await u.post('/api/marks/seen');

  // opening a gift thanks the sender by itself
  await u.post('/api/gifts', { to: 'violetowl', item: 'tide' });
  await v.post('/api/gifts/open');
  const thanks = (await u.get('/api/neighbours')).json().news;
  assert.deepEqual(thanks.map((x) => [x.from, x.kind, x.item]), [['violetowl', 'thanks', 'tide']]);
  assert.equal((await v.post('/api/marks', { to: 'umberfox', kind: 'thanks' })).json().error, 'bad_mark', 'a thank-you cannot be sent by hand');

  // once they are not neighbours, what was left is not shown
  await v.post('/api/marks/seen');
  await u.post('/api/marks', { to: 'violetowl', kind: 'star' });
  await u.post('/api/neighbours/remove', { username: 'violetowl' });
  assert.deepEqual((await v.get('/api/neighbours')).json().news, []);
});

test('a neighbour is told how their Glimmerkin did at the fair', { skip }, async () => {
  const f = await join(app, db, 'fernmoth', { save: withNest('Fern') });
  const g = await join(app, db, 'gorsejay', { save: withNest('Gorse') });
  await g.post('/api/neighbours', { code: (await f.get('/api/neighbours')).json().code });
  await f.post('/api/neighbours/accept', { username: 'gorsejay' });
  assert.equal((await f.post('/api/marks', { to: 'gorsejay', kind: 'fair', item: '7' })).json().error, 'bad_mark');
  const told = await f.post('/api/marks', { to: 'gorsejay', kind: 'fair', item: '2' });
  assert.equal(told.statusCode, 200);
  assert.equal(told.json().neighbours[0].marked, null, 'the fair is not the day\'s mark');
  assert.equal((await f.post('/api/marks', { to: 'gorsejay', kind: 'fair', item: '1' })).json().error, 'already_marked');
  assert.equal((await f.post('/api/marks', { to: 'gorsejay', kind: 'heart' })).statusCode, 200, 'a mark can still be left');
  assert.deepEqual((await g.get('/api/neighbours')).json().news.map((m) => [m.from, m.kind, m.item]), [['fernmoth', 'heart', null], ['fernmoth', 'fair', '2']]);
});

test('the morning after: 8 in the owner\'s time, at least eight hours on', () => {
  const H = 3_600_000, day0 = Date.UTC(2026, 11, 3);
  assert.equal(morningAfter(day0 + 20 * H, 0), day0 + 32 * H, '8 pm UTC: 8 the next morning');
  assert.equal(morningAfter(day0 + 2 * H, 0), day0 + 32 * H, '2 am: not 8 the same morning, only six hours on');
  assert.equal(morningAfter(day0 + 20 * H, 300), day0 + 37 * H, 'five hours behind UTC: 8 there is 13:00 UTC');
  assert.equal(morningAfter(day0 + 20 * H, -60), day0 + 31 * H, 'an hour ahead');
});

test('sleepovers: asking, yes, staying the night, coming home', { skip }, async () => {
  const h = await join(app, db, 'hazelmouse', { save: withNest('Hazel') });
  const o = await join(app, db, 'oakstoat', { save: withNest('Oak') });
  const x = await join(app, db, 'xyloteal');
  await o.post('/api/neighbours', { code: (await h.get('/api/neighbours')).json().code });
  const pip = { id: 'l9', name: 'Fino', kind: 'tide', seed: 55, xp: 12, pantry: 'no' };
  assert.equal((await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip, tz: 0 })).json().error, 'not_neighbours');
  await h.post('/api/neighbours/accept', { username: 'oakstoat' });
  assert.equal((await o.post('/api/sleepovers', { to: 'hazelmouse', little: { name: 'x' } })).json().error, 'bad_little');
  const early = await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip, tz: 0 });
  assert.deepEqual([early.statusCode, early.json().error], [403, 'not_close'], 'not until two hearts');
  await closeBy(o, 'hazelmouse');

  const asked = (await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip, tz: 0 })).json();
  assert.deepEqual([asked.sleep.to, asked.sleep.state, asked.sleep.little.name, asked.sleep.back], ['hazelmouse', 'asked', 'Fino', null]);
  assert.equal('pantry' in asked.sleep.little, false, 'only what drawing needs');
  assert.equal((await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip })).json().error, 'already_away', 'one at a time');
  const hv = (await h.get('/api/neighbours')).json();
  assert.deepEqual(hv.sleepAsks.map((a) => [a.from, a.little.name]), [['oakstoat', 'Fino']]);
  assert.equal((await x.post('/api/sleepovers/accept', { id: hv.sleepAsks[0].id })).json().error, 'no_ask', 'only the neighbour asked');

  // yes: staying until the morning after, with a friend from the host's littles
  const yes = (await h.post('/api/sleepovers/accept', { id: hv.sleepAsks[0].id })).json();
  assert.deepEqual(yes.sleepAsks, []);
  assert.deepEqual(yes.guests.map((g) => [g.from, g.little.name]), [['oakstoat', 'Fino']]);
  const away = (await o.get('/api/neighbours')).json().sleep;
  assert.equal(away.state, 'staying');
  assert.equal(away.back, morningAfter(clock.t, 0));
  assert.equal((await o.post('/api/sleepovers/home')).json().error, 'not_yet');
  clock.t = away.back;
  const home = (await o.post('/api/sleepovers/home')).json();
  assert.equal(home.host, 'hazelmouse');
  assert.equal(home.pet.name, 'Hazel');
  assert.equal(home.friend.name, 'Pip');
  assert.equal(JSON.stringify(home).includes('pantry'), false);
  assert.equal((await o.get('/api/neighbours')).json().sleep, null);
  assert.deepEqual((await h.get('/api/neighbours')).json().guests, []);
  assert.equal((await o.post('/api/sleepovers/home')).json().error, 'not_away');

  // no thanks, and taking an ask back
  let ask = (await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip })).json().sleep;
  await h.post('/api/sleepovers/cancel', { id: ask.id });
  assert.equal((await o.get('/api/neighbours')).json().sleep, null, 'no thanks');
  ask = (await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip })).json().sleep;
  await o.post('/api/sleepovers/cancel', { id: ask.id });
  assert.deepEqual((await h.get('/api/neighbours')).json().sleepAsks, [], 'taken back');
  // an ask not answered in a day goes
  await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip });
  clock.t += 86_400_001;
  assert.equal((await o.get('/api/neighbours')).json().sleep, null);

  // removing a neighbour sends a little staying there home at once
  ask = (await o.post('/api/sleepovers', { to: 'hazelmouse', little: pip })).json().sleep;
  await h.post('/api/sleepovers/accept', { id: ask.id });
  await h.post('/api/neighbours/remove', { username: 'oakstoat' });
  assert.equal((await o.get('/api/neighbours')).json().sleep, null);
  assert.deepEqual((await h.get('/api/neighbours')).json().guests, []);
});

test('at most two littles staying at once', { skip }, async () => {
  const host = await join(app, db, 'hostwren', { save: withNest('Host') });
  const code = (await host.get('/api/neighbours')).json().code;
  const ids = [], gs = [];
  for (const u of ['gueston', 'guesttwo', 'guestri']) {
    const g = await join(app, db, u, { save: withNest(u) });
    await g.post('/api/neighbours', { code });
    await host.post('/api/neighbours/accept', { username: u });
    gs.push(g);
  }
  for (let d = 0; d < 3; d++) { for (const g of gs) await g.post('/api/marks', { to: 'hostwren', kind: 'wave' }); clock.t += 86_400_000; }
  for (const g of gs) ids.push((await g.post('/api/sleepovers', { to: 'hostwren', little: { name: 'L', kind: 'gale', seed: 3 } })).json().sleep.id);
  await host.post('/api/sleepovers/accept', { id: ids[0] });
  await host.post('/api/sleepovers/accept', { id: ids[1] });
  const full = await host.post('/api/sleepovers/accept', { id: ids[2] });
  assert.equal(full.statusCode, 409);
  assert.equal(full.json().error, 'nest_full');
});

test('gifts worth sending: seeds, spares, pictures, and what a board asks for', { skip }, async () => {
  const k = await join(app, db, 'kitefinch', { save: withNest('Kite') });
  const l = await join(app, db, 'larchvole', { save: withNest('Larch') });
  await l.post('/api/neighbours', { code: (await k.get('/api/neighbours')).json().code });
  await k.post('/api/neighbours/accept', { username: 'larchvole' });
  for (const bad of ['seed:mud', 'tool:sword', 'charm:X', 'dust', 'pics']) assert.equal((await l.post('/api/gifts', { to: 'kitefinch', item: bad })).json().error, 'bad_gift', bad);
  assert.equal((await l.post('/api/gifts', { to: 'kitefinch', item: 'pic', data: { pet: 'nope' } })).json().error, 'bad_gift');
  const pic = { at: 5, h: 9.5, s: 'winter', z: false, pet: { name: 'Larch', seed: 4, xp: 10, diet: {}, marks: [], secret: 1 }, ls: [{ kind: 'gale', seed: 3, name: 'Wisp', pantry: 9, grown: 1 }], dust: 99 };
  assert.equal((await l.post('/api/gifts', { to: 'kitefinch', item: 'pic', data: pic })).statusCode, 200);
  const got = (await k.post('/api/gifts/open')).json().gifts[0];
  assert.equal(got.item, 'pic');
  assert.equal(got.data.pet.name, 'Larch');
  assert.deepEqual(got.data.ls.map((x) => [x.name, x.grown]), [['Wisp', 1]]);
  assert.equal(JSON.stringify(got).includes('secret') || JSON.stringify(got).includes('pantry') || JSON.stringify(got).includes('dust'), false);
  clock.t += 86_400_000;
  assert.equal((await l.post('/api/gifts', { to: 'kitefinch', item: 'seed:bloom' })).statusCode, 200);
  clock.t += 86_400_000;
  assert.equal((await l.post('/api/gifts', { to: 'kitefinch', item: 'charm:clover' })).statusCode, 200);
  assert.deepEqual((await k.post('/api/gifts/open')).json().gifts.map((g) => g.item), ['seed:bloom', 'charm:clover']);

  // today's wants: only what can be given, three at most, and only today
  assert.deepEqual((await k.post('/api/neighbours/wants', { wants: ['tide', 'seed:glow', 'dust', 'pic', 'tide', 'tool:key', 'stone'] })).json().wants, ['tide', 'seed:glow', 'tool:key']);
  assert.deepEqual((await l.get('/api/neighbours')).json().neighbours[0].wants, ['tide', 'seed:glow', 'tool:key']);
  clock.t += 86_400_000;
  assert.deepEqual((await l.get('/api/neighbours')).json().neighbours[0].wants, [], 'yesterday\'s board is gone');
});

test('neighbour hearts: days spent together, either way, whatever was done', { skip }, async () => {
  assert.deepEqual([0, 1, 2, 3, 9, 10, 24, 25, 400].map(heartsFor), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
  const m = await join(app, db, 'mapleshrew', { save: withNest('Maple') });
  const n = await join(app, db, 'nettlewren', { save: withNest('Nettle') });
  const other = await join(app, db, 'otherpika', { save: withNest('Other') });
  await n.post('/api/neighbours', { code: (await m.get('/api/neighbours')).json().code });
  await m.post('/api/neighbours/accept', { username: 'nettlewren' });
  await other.post('/api/neighbours', { code: (await m.get('/api/neighbours')).json().code });
  await m.post('/api/neighbours/accept', { username: 'otherpika' });
  const hearts = async (who) => (await who.get('/api/neighbours')).json().neighbours.map((x) => [x.username, x.days, x.hearts]);
  assert.deepEqual(await hearts(m), [['nettlewren', 0, 0], ['otherpika', 0, 0]]);

  // a day: a visit and a wave the same day count once, from either side
  await m.get('/api/neighbours/nest?username=nettlewren');
  await n.post('/api/marks', { to: 'mapleshrew', kind: 'wave' });
  await m.get('/api/neighbours/nest?username=nettlewren');
  assert.deepEqual((await hearts(m))[0], ['nettlewren', 1, 1]);
  assert.deepEqual((await hearts(n))[0], ['mapleshrew', 1, 1], 'the same both ways');
  await n.post('/api/marks/seen');
  await m.get('/api/neighbours/nest?username=nettlewren');
  assert.deepEqual((await n.get('/api/neighbours')).json().news, [], 'a visit is never news');
  // a gift the next day, a thank-you the day after
  clock.t += 86_400_000; await n.post('/api/gifts', { to: 'mapleshrew', item: 'tide' });
  clock.t += 86_400_000; await m.post('/api/gifts/open');
  assert.deepEqual((await hearts(m))[0], ['nettlewren', 3, 2]);
  assert.deepEqual((await hearts(m))[1], ['otherpika', 0, 0], 'only this pair');
  clock.t += 86_400_000;
});
