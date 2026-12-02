import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { browser, DATABASE_URL, freshApp, join, sampleSave } from './helpers.js';

const skip = DATABASE_URL ? false : 'DATABASE_URL is not set';
let app, db, clock, close;
before(async () => { if (!skip) ({ app, db, clock, close } = await freshApp()); });
after(async () => { if (close) await close(); });

const withNest = (name) => ({ ...sampleSave(name), littles: [{ id: 'l1', kind: 'ember', name: 'Pip', seed: 7, xp: 99, rare: 'frost', path: 'adv', secret: 'x' }], pantry: { ember: 9 }, dust: 999 });

test('neighbours need a session', { skip }, async () => {
  const b = browser(app);
  for (const [m, url] of [['get', '/api/neighbours'], ['post', '/api/neighbours'], ['post', '/api/neighbours/accept'], ['post', '/api/neighbours/remove'], ['get', '/api/neighbours/nest?username=x'], ['post', '/api/gifts'], ['post', '/api/gifts/open']]) {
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
  assert.deepEqual(b1.neighbours, [{ username: 'annfox', creature: null, form: null, mutual: false, gifted: false }]);
  assert.deepEqual((await ann.get('/api/neighbours')).json().asks, [{ username: 'bobadger' }]);
  assert.equal((await bo.get('/api/neighbours/nest?username=annfox')).json().error, 'not_neighbours');
  assert.equal((await bo.post('/api/gifts', { to: 'annfox', item: 'ember' })).json().error, 'not_neighbours');

  // Ann says yes
  assert.equal((await ann.post('/api/neighbours/accept', { username: 'cyowl' })).json().error, 'no_ask');
  const a1 = (await ann.post('/api/neighbours/accept', { username: 'BoBadger' })).json();
  assert.deepEqual(a1.asks, []);
  assert.deepEqual(a1.neighbours, [{ username: 'bobadger', creature: 'Tuft', form: 'Hatchling', mutual: true, gifted: false }]);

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
