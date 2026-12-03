import { randomInt } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { isObject, refuse, requireAccount, type Account, type Context } from '../http.js';
import { creatureForm } from '../saves.js';

/**
 * Neighbours (spec 4.4.29). A player shares a code; another player who types it in asks to be neighbours, and once
 * the first says yes they are. Neighbours can look at each other's nest, as a picture made from the save, and send
 * one berry a day each way. There is no chat and no free text: the only words anyone sees are usernames and
 * creatures' names, and only between players who chose each other.
 */
export const NEIGHBOURS_MAX = 24;
export const GIFT_ITEMS = ['ember', 'tide', 'stone', 'bloom', 'gale', 'glow'] as const;
/** What else can be given: a seed for the garden, a spare tool or charm, or a picture from the journal. */
const GIFT_OTHER = /^(seed:(ember|tide|stone|bloom|gale|glow)|tool:(seed|lantern|key|bell)|charm:[a-z]{2,12}|pic)$/;
export const giftOk = (item: unknown): item is string => typeof item === 'string' && ((GIFT_ITEMS as readonly string[]).includes(item) || GIFT_OTHER.test(item));
/** A picture from the journal, as drawing needs it: the hour, the season, the Glimmerkin and up to eight littles. */
export function giftPicture(v: unknown): object | null {
  if (!isObject(v)) return null;
  const nest = nestPicture({ pet: v.pet, littles: v.ls });
  if (!nest) return null;
  const n = nest as { pet: object; littles: Record<string, unknown>[] }, src = (Array.isArray(v.ls) ? v.ls : []).filter(isObject);
  const ls = n.littles.map((l, i) => (src[i]?.grown === 1 ? { ...l, grown: 1 } : l)).filter((l) => l.kind);
  const h = num(v.h), at = num(v.at);
  return { at: at ?? 0, h: h !== undefined && h >= 0 && h < 24 ? h : 12, s: str(v.s, 8) ?? 'spring', z: v.z === true, pet: n.pet, ls };
}
/** What can be left on a visit, one a day to each neighbour. A thank-you ('thanks') is sent only by opening a gift. */
export const MARKS = ['wave', 'heart', 'flower', 'star'] as const;
const MARKS_SHOWN = 30;
/** Sleepovers: how many guests a nest can have at once, how long an ask waits, and the earliest a little comes home. */
export const GUESTS_MAX = 2;
const ASK_WAITS = 86_400_000;
const NIGHT_AT_LEAST = 8 * 3_600_000;
/** The next 8 in the morning, in the owner's time (tz = minutes behind UTC, as a browser's getTimezoneOffset), at least
 *  eight hours from t. */
export function morningAfter(t: number, tz: number): number {
  const local = t - tz * 60_000, day = Math.floor(local / 86_400_000) * 86_400_000;
  let at = day + 8 * 3_600_000 + tz * 60_000;
  while (at < t + NIGHT_AT_LEAST) at += 86_400_000;
  return at;
}
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0, O, 1 or I to mix up

function newCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s.slice(0, 4) + '-' + s.slice(4);
}
/** A typed code, tidied: capitals, no spaces, the dash put back. Null when it cannot be one. */
export function tidyCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const s = value.toUpperCase().replace(/[\s-]+/g, '');
  if (s.length !== 8 || [...s].some((ch) => !CODE_ALPHABET.includes(ch))) return null;
  return s.slice(0, 4) + '-' + s.slice(4);
}
/** The day on the server's clock, for one gift a day. */
const dayOf = (t: number) => Math.floor(t / 86_400_000);

const str = (v: unknown, max = 40) => (typeof v === 'string' && v.length <= max ? v : undefined);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length <= 20).slice(0, 12) : undefined);
function numMap(v: unknown): Record<string, number> | undefined {
  if (!isObject(v)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(v).slice(0, 12)) if (k.length <= 12 && typeof x === 'number' && Number.isFinite(x)) out[k] = x;
  return out;
}
function strMap(v: unknown): Record<string, string> | undefined {
  if (!isObject(v)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(v).slice(0, 6)) if (k.length <= 12 && typeof x === 'string' && x.length <= 20) out[k] = x;
  return out;
}

/** A little as drawing needs it, and nothing else. */
export function littlePicture(l: unknown): object | null {
  if (!isObject(l) || typeof l.kind !== 'string' || typeof l.seed !== 'number') return null;
  return { name: str(l.name), kind: str(l.kind, 12), kind2: str(l.kind2, 12), seed: num(l.seed), xp: num(l.xp), rare: str(l.rare, 12), path: str(l.path, 12), mark: str(l.mark, 20) };
}

/**
 * What a neighbour sees of a nest: the creature and the littles at home, as the game needs to draw them, and nothing
 * else from the save.
 */
export function nestPicture(doc: unknown): object | null {
  if (!isObject(doc) || !isObject(doc.pet)) return null;
  const p = doc.pet;
  const pet = { name: str(p.name), seed: num(p.seed), xp: num(p.xp), diet: numMap(p.diet), marks: strs(p.marks), form: str(p.form, 12), wear: strMap(p.wear), hue0: num(p.hue0), asleep: p.asleep === true };
  const littles = (Array.isArray(doc.littles) ? doc.littles : []).filter(isObject).slice(0, 8).map((l) => ({
    name: str(l.name), kind: str(l.kind, 12), kind2: str(l.kind2, 12), seed: num(l.seed), xp: num(l.xp), rare: str(l.rare, 12), path: str(l.path, 12), mark: str(l.mark, 20),
  }));
  return { pet, littles, gen: num(doc.gen) ?? 1, quests: num(doc.quests) ?? 0 };
}

async function codeFor(ctx: Context, account: Account): Promise<string> {
  const held = (await ctx.db.query('SELECT code FROM neighbour_codes WHERE account_id = $1', [account.id])).rows[0];
  if (held) return held.code;
  for (;;) {
    const row = (await ctx.db.query(
      'INSERT INTO neighbour_codes (account_id, code) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING code', [account.id, newCode()],
    )).rows[0];
    if (row) return row.code;
    const again = (await ctx.db.query('SELECT code FROM neighbour_codes WHERE account_id = $1', [account.id])).rows[0];
    if (again) return again.code;   // another request made one first
  }
}

/** Neighbour hearts: days on which either of a pair did anything for the other (a visit, a mark, a gift, a thank-you, a
    fair place, a sleepover), and the hearts they make. Sleepovers open at two. */
export const HEART_DAYS = [1, 3, 10, 25] as const;
export const SLEEP_HEARTS = 2;
export const heartsFor = (days: number): number => HEART_DAYS.filter((d) => days >= d).length;
const PAIR_DAYS = `(SELECT count(*) FROM (
    SELECT g.day FROM gifts g WHERE (g.from_id = $A AND g.to_id = $B) OR (g.from_id = $B AND g.to_id = $A)
    UNION SELECT m.day FROM marks m WHERE (m.from_id = $A AND m.to_id = $B) OR (m.from_id = $B AND m.to_id = $A)) d)`;
const pairDays = (a: string, b: string): string => PAIR_DAYS.replaceAll('$A', a).replaceAll('$B', b);
async function heartsBetween(ctx: Context, a: string, b: string): Promise<number> {
  const r = (await ctx.db.query(`SELECT ${pairDays('$1', '$2')} AS days`, [a, b])).rows[0];
  return heartsFor(Number(r?.days) || 0);
}

/** Everything the Neighbours sheet shows. */
async function overview(ctx: Context, account: Account): Promise<object> {
  const day = dayOf(ctx.now());
  const mine = (await ctx.db.query(
    `SELECT a.username, s.doc #>> '{pet,name}' AS creature, s.doc #>> '{pet,xp}' AS xp,
            EXISTS (SELECT 1 FROM neighbours r WHERE r.account_id = n.other_id AND r.other_id = n.account_id) AS mutual,
            EXISTS (SELECT 1 FROM gifts g WHERE g.from_id = n.account_id AND g.to_id = n.other_id AND g.day = $2) AS gifted,
            (SELECT m.kind FROM marks m WHERE m.from_id = n.account_id AND m.to_id = n.other_id AND m.day = $2 AND m.kind IN ('wave', 'heart', 'flower', 'star') LIMIT 1) AS marked,
            s.doc -> 'pet' AS pet,
            (SELECT c.wants FROM neighbour_codes c WHERE c.account_id = n.other_id AND c.wants_day = $2) AS wants,
            ${pairDays('n.account_id', 'n.other_id')} AS days
       FROM neighbours n JOIN accounts a ON a.id = n.other_id LEFT JOIN saves s ON s.account_id = n.other_id
      WHERE n.account_id = $1 ORDER BY n.created_at`,
    [account.id, day],
  )).rows;
  const asks = (await ctx.db.query(
    `SELECT a.username FROM neighbours n JOIN accounts a ON a.id = n.account_id
      WHERE n.other_id = $1 AND NOT EXISTS (SELECT 1 FROM neighbours r WHERE r.account_id = $1 AND r.other_id = n.account_id)
      ORDER BY n.created_at`,
    [account.id],
  )).rows;
  const gifts = (await ctx.db.query(
    `SELECT g.id, a.username AS "from", g.item FROM gifts g JOIN accounts a ON a.id = g.from_id
      WHERE g.to_id = $1 AND g.opened_at IS NULL ORDER BY g.id`,
    [account.id],
  )).rows;
  // Marks left since the player last looked, from neighbours who are still neighbours, newest first.
  const news = (await ctx.db.query(
    `SELECT m.id, a.username AS "from", m.kind, m.item, m.created_at, s.doc AS doc FROM marks m
       JOIN accounts a ON a.id = m.from_id LEFT JOIN saves s ON s.account_id = m.from_id
      WHERE m.to_id = $1 AND m.seen_at IS NULL
        AND EXISTS (SELECT 1 FROM neighbours n WHERE n.account_id = $1 AND n.other_id = m.from_id)
        AND EXISTS (SELECT 1 FROM neighbours r WHERE r.account_id = m.from_id AND r.other_id = $1)
      ORDER BY m.id DESC LIMIT ${MARKS_SHOWN}`,
    [account.id],
  )).rows;
  // Sleepovers: this player's little away or asked for, asks to have a little to stay, and guests staying here
  await ctx.db.query(`DELETE FROM sleepovers WHERE state = 'asked' AND asked_at < $1`, [new Date(ctx.now() - ASK_WAITS)]);
  const sleep = (await ctx.db.query(
    `SELECT z.id, a.username AS "to", z.state, z.back_at, z.little FROM sleepovers z JOIN accounts a ON a.id = z.to_id WHERE z.from_id = $1`, [account.id],
  )).rows[0];
  const hosting = (await ctx.db.query(
    `SELECT z.id, a.username AS "from", z.state, z.back_at, z.little FROM sleepovers z JOIN accounts a ON a.id = z.from_id WHERE z.to_id = $1 ORDER BY z.id`, [account.id],
  )).rows;
  return {
    sleep: sleep ? { id: Number(sleep.id), to: sleep.to, state: sleep.state, back: sleep.back_at === null ? null : Number(sleep.back_at), little: sleep.little } : null,
    sleepAsks: hosting.filter((r) => r.state === 'asked').map((r) => ({ id: Number(r.id), from: r.from, little: r.little })),
    guests: hosting.filter((r) => r.state === 'staying').map((r) => ({ id: Number(r.id), from: r.from, little: r.little, back: Number(r.back_at) })),
    code: await codeFor(ctx, account),
    neighbours: mine.map((r) => ({ username: r.username, creature: r.mutual ? r.creature : null, form: r.mutual && r.xp !== null ? creatureForm(Number(r.xp) || 0) : null, mutual: r.mutual, gifted: r.gifted, marked: r.mutual ? r.marked : null, pet: r.mutual ? (nestPicture({ pet: r.pet }) as { pet: object } | null)?.pet ?? null : null, wants: r.mutual && Array.isArray(r.wants) ? r.wants : [], days: r.mutual ? Number(r.days) || 0 : 0, hearts: r.mutual ? heartsFor(Number(r.days) || 0) : 0 })),
    asks: asks.map((r) => ({ username: r.username })),
    gifts: gifts.map((r) => ({ id: Number(r.id), from: r.from, item: r.item })),
    news: news.map((r) => {
      const pic = nestPicture(r.doc) as { pet: { name?: string } } | null;
      return { id: Number(r.id), from: r.from, kind: r.kind, item: r.item, at: new Date(r.created_at).getTime(), creature: pic?.pet.name ?? null, pet: pic?.pet ?? null };
    }),
    max: NEIGHBOURS_MAX,
  };
}

/** The other account, by username, if the two are neighbours both ways. */
async function neighbour(ctx: Context, account: Account, username: unknown): Promise<{ id: string; username: string } | null> {
  if (typeof username !== 'string' || username.length > 40) return null;
  return (await ctx.db.query(
    `SELECT a.id, a.username FROM accounts a
      WHERE lower(a.username) = lower($2)
        AND EXISTS (SELECT 1 FROM neighbours n WHERE n.account_id = $1 AND n.other_id = a.id)
        AND EXISTS (SELECT 1 FROM neighbours r WHERE r.account_id = a.id AND r.other_id = $1)`,
    [account.id, username],
  )).rows[0] ?? null;
}

export function neighbourRoutes(app: FastifyInstance, ctx: Context): void {
  app.get('/api/neighbours', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    return reply.send(await overview(ctx, account));
  });

  // Typing in someone's code asks to be their neighbour; if they had already asked, it is a yes.
  app.post('/api/neighbours', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    const code = tidyCode(body.code);
    if (!code) return refuse(reply, 400, 'bad_code', 'A neighbour code is eight letters and numbers, like ABCD-2345. Check it and try again.');
    const other = (await ctx.db.query('SELECT account_id FROM neighbour_codes WHERE code = $1', [code])).rows[0];
    if (!other) return refuse(reply, 404, 'no_such_code', 'Nobody has that code. Check it with whoever gave it to you.');
    if (other.account_id === account.id) return refuse(reply, 400, 'own_code', 'That is your own code. Give it to someone else so they can add you.');
    const blocked = (await ctx.db.query('SELECT 1 FROM neighbour_blocks WHERE account_id = $1 AND other_id = $2', [other.account_id, account.id])).rows[0];
    if (blocked) return refuse(reply, 403, 'said_no', 'That player said no thanks, so you cannot ask again. They can still ask you.');
    const count = (await ctx.db.query('SELECT count(*)::int AS n FROM neighbours WHERE account_id = $1', [account.id])).rows[0].n;
    const already = (await ctx.db.query('SELECT 1 FROM neighbours WHERE account_id = $1 AND other_id = $2', [account.id, other.account_id])).rows[0];
    if (!already && count >= NEIGHBOURS_MAX) return refuse(reply, 409, 'too_many', `You have ${NEIGHBOURS_MAX} neighbours, the most there can be. Remove one first.`);
    await ctx.db.query('INSERT INTO neighbours (account_id, other_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [account.id, other.account_id]);
    await ctx.db.query('DELETE FROM neighbour_blocks WHERE account_id = $1 AND other_id = $2', [account.id, other.account_id]);   // asking them lifts a no
    return reply.send(await overview(ctx, account));
  });

  // A new code: the old one stops working at once. Neighbours stay neighbours.
  app.post('/api/neighbours/code', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    await codeFor(ctx, account);
    for (;;) {
      const row = (await ctx.db.query(
        `UPDATE neighbour_codes SET code = $2 WHERE account_id = $1 AND NOT EXISTS (SELECT 1 FROM neighbour_codes WHERE code = $2) RETURNING code`, [account.id, newCode()],
      ).catch(() => ({ rows: [] }))).rows[0];
      if (row) break;
    }
    return reply.send(await overview(ctx, account));
  });

  // Saying yes to someone who asked.
  app.post('/api/neighbours/accept', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    const asker = typeof body.username === 'string' ? (await ctx.db.query(
      `SELECT a.id FROM accounts a JOIN neighbours n ON n.account_id = a.id AND n.other_id = $1 WHERE lower(a.username) = lower($2)`,
      [account.id, body.username],
    )).rows[0] : null;
    if (!asker) return refuse(reply, 404, 'no_ask', 'That player has not asked to be your neighbour.');
    const count = (await ctx.db.query('SELECT count(*)::int AS n FROM neighbours WHERE account_id = $1', [account.id])).rows[0].n;
    if (count >= NEIGHBOURS_MAX) return refuse(reply, 409, 'too_many', `You have ${NEIGHBOURS_MAX} neighbours, the most there can be. Remove one first.`);
    await ctx.db.query('INSERT INTO neighbours (account_id, other_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [account.id, asker.id]);
    return reply.send(await overview(ctx, account));
  });

  // Removing a neighbour, or saying no to one who asked, ends it both ways. Saying no to an ask also stops that player
  // asking again.
  app.post('/api/neighbours/remove', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    if (typeof body.username === 'string') {
      await ctx.db.query(
        `INSERT INTO neighbour_blocks (account_id, other_id)
           SELECT $1, a.id FROM accounts a JOIN neighbours n ON n.account_id = a.id AND n.other_id = $1
            WHERE lower(a.username) = lower($2) AND NOT EXISTS (SELECT 1 FROM neighbours r WHERE r.account_id = $1 AND r.other_id = a.id)
         ON CONFLICT DO NOTHING`,
        [account.id, body.username],
      );
      await ctx.db.query(
        `DELETE FROM sleepovers z USING accounts a
          WHERE lower(a.username) = lower($2) AND ((z.from_id = $1 AND z.to_id = a.id) OR (z.from_id = a.id AND z.to_id = $1))`,
        [account.id, body.username],
      );
      await ctx.db.query(
        `DELETE FROM neighbours n USING accounts a
          WHERE lower(a.username) = lower($2) AND ((n.account_id = $1 AND n.other_id = a.id) OR (n.account_id = a.id AND n.other_id = $1))`,
        [account.id, body.username],
      );
    }
    return reply.send(await overview(ctx, account));
  });

  // A neighbour's nest, as a picture to draw.
  app.get('/api/neighbours/nest', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const q = isObject(request.query) ? request.query : {};
    const other = await neighbour(ctx, account, q.username);
    if (!other) return refuse(reply, 404, 'not_neighbours', 'You can only visit a neighbour who has added you back.');
    const row = (await ctx.db.query('SELECT doc FROM saves WHERE account_id = $1', [other.id])).rows[0];
    const nest = row ? nestPicture(row.doc) : null;
    if (!nest) return refuse(reply, 404, 'no_nest', `${other.username} has not saved a nest yet. Try again after they have played.`);
    await ctx.db.query(
      `INSERT INTO marks (from_id, to_id, kind, day, seen_at) VALUES ($1, $2, 'visit', $3, now()) ON CONFLICT DO NOTHING`,
      [account.id, other.id, dayOf(ctx.now())],
    );
    return reply.send({ username: other.username, nest });
  });

  // One berry a day to each neighbour.
  app.post('/api/gifts', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    if (!giftOk(body.item)) return refuse(reply, 400, 'bad_gift', 'A gift is a berry, a seed, a spare tool or charm, or a picture. Choose one and try again.');
    const pic = body.item === 'pic' ? giftPicture(body.data) : null;
    if (body.item === 'pic' && !pic) return refuse(reply, 400, 'bad_gift', 'That picture could not be sent. Choose another and try again.');
    const other = await neighbour(ctx, account, body.to);
    if (!other) return refuse(reply, 404, 'not_neighbours', 'You can only send a gift to a neighbour who has added you back.');
    const sent = (await ctx.db.query(
      'INSERT INTO gifts (from_id, to_id, item, day, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id',
      [account.id, other.id, body.item, dayOf(ctx.now()), pic ? JSON.stringify(pic) : null],
    )).rows[0];
    if (!sent) return refuse(reply, 409, 'already_gifted', `You have already sent ${other.username} a gift today. Send another tomorrow.`);
    return reply.send(await overview(ctx, account));
  });

  // Opening every gift waiting: they are the player's from now on, and the game adds them to the pantry.
  app.post('/api/gifts/open', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const rows = (await ctx.db.query(
      `UPDATE gifts g SET opened_at = now() FROM accounts a
        WHERE g.to_id = $1 AND g.opened_at IS NULL AND a.id = g.from_id
        RETURNING g.id, a.username AS "from", g.item, g.data`,
      [account.id],
    )).rows;
    // a thank-you goes back for each, by itself
    for (const r of rows) {
      await ctx.db.query(
        `INSERT INTO marks (from_id, to_id, kind, item, day) SELECT $1, g.from_id, 'thanks', g.item, $3 FROM gifts g WHERE g.id = $2`,
        [account.id, r.id, dayOf(ctx.now())],
      );
    }
    return reply.send({ gifts: rows.map((r) => ({ id: Number(r.id), from: r.from, item: r.item, ...(r.data ? { data: r.data } : {}) })).sort((x, y) => x.id - y.id) });
  });

  // What this player's requests board asks for today that a neighbour could give: berries, seeds, tools or charms.
  app.post('/api/neighbours/wants', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    const wants = Array.isArray(body.wants) ? [...new Set(body.wants.filter((w) => giftOk(w) && w !== 'pic'))].slice(0, 3) : [];
    await codeFor(ctx, account);
    await ctx.db.query('UPDATE neighbour_codes SET wants = $2, wants_day = $3 WHERE account_id = $1', [account.id, JSON.stringify(wants), dayOf(ctx.now())]);
    return reply.send({ wants });
  });

  // Leaving a mark on a visit: one a day to each neighbour.
  app.post('/api/marks', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    // 'fair' is sent by the game when a neighbour's Glimmerkin was in this player's Saturday fair: item is its place
    const fair = body.kind === 'fair';
    if (fair ? !['1', '2', '3', '4'].includes(body.item as string) : !MARKS.includes(body.kind as (typeof MARKS)[number])) return refuse(reply, 400, 'bad_mark', 'Leave a wave, a heart, a flower or a sparkle.');
    const other = await neighbour(ctx, account, body.to);
    if (!other) return refuse(reply, 404, 'not_neighbours', 'You can only leave something for a neighbour who has added you back.');
    const left = (await ctx.db.query(
      'INSERT INTO marks (from_id, to_id, kind, item, day) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id',
      [account.id, other.id, body.kind, fair ? body.item : null, dayOf(ctx.now())],
    )).rows[0];
    if (!left) return refuse(reply, 409, 'already_marked', fair ? `${other.username} has already heard about today's fair.` : `You have already left ${other.username} something today. Leave another tomorrow.`);
    return reply.send(await overview(ctx, account));
  });

  // Asking a neighbour to have one of this player's littles to stay the night.
  app.post('/api/sleepovers', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    const little = littlePicture(body.little);
    if (!little) return refuse(reply, 400, 'bad_little', 'Choose a little to go and try again.');
    const other = await neighbour(ctx, account, body.to);
    if (!other) return refuse(reply, 404, 'not_neighbours', 'A little can only stay with a neighbour who has added you back.');
    if (await heartsBetween(ctx, account.id, other.id) < SLEEP_HEARTS) return refuse(reply, 403, 'not_close', `Sleepovers open at two hearts. Visit ${other.username}, leave something or send a gift on a few more days, then ask again.`);
    const tz = typeof body.tz === 'number' && Number.isInteger(body.tz) && Math.abs(body.tz) <= 900 ? body.tz : 0;
    await ctx.db.query(`DELETE FROM sleepovers WHERE from_id = $1 AND state = 'asked' AND asked_at < $2`, [account.id, new Date(ctx.now() - ASK_WAITS)]);
    const made = (await ctx.db.query(
      'INSERT INTO sleepovers (from_id, to_id, little, tz, asked_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id',
      [account.id, other.id, JSON.stringify(little), tz, new Date(ctx.now())],
    )).rows[0];
    if (!made) return refuse(reply, 409, 'already_away', 'One of your littles is already asked for or away. One sleepover at a time.');
    return reply.send(await overview(ctx, account));
  });

  // The neighbour says yes: the little is staying, and comes home the next morning.
  app.post('/api/sleepovers/accept', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    const ask = (await ctx.db.query(`SELECT id, tz, from_id FROM sleepovers WHERE id = $1 AND to_id = $2 AND state = 'asked'`, [Number(body.id) || 0, account.id])).rows[0];
    if (!ask) return refuse(reply, 404, 'no_ask', 'That ask has gone. It may have been taken back.');
    const staying = (await ctx.db.query(`SELECT count(*)::int AS n FROM sleepovers WHERE to_id = $1 AND state = 'staying'`, [account.id])).rows[0].n;
    if (staying >= GUESTS_MAX) return refuse(reply, 409, 'nest_full', `You have ${GUESTS_MAX} littles staying already. Say yes after one has gone home.`);
    const mine = (await ctx.db.query('SELECT doc FROM saves WHERE account_id = $1', [account.id])).rows[0];
    const pic = mine ? nestPicture(mine.doc) as { pet: object; littles: object[] } | null : null;
    const friend = pic && pic.littles.length ? pic.littles[randomInt(pic.littles.length)] : null;
    await ctx.db.query(
      `UPDATE sleepovers SET state = 'staying', back_at = $2, friend = $3, host_pet = $4 WHERE id = $1`,
      [ask.id, morningAfter(ctx.now(), ask.tz), friend ? JSON.stringify(friend) : null, pic ? JSON.stringify(pic.pet) : null],
    );
    await ctx.db.query(`INSERT INTO marks (from_id, to_id, kind, day, seen_at) VALUES ($1, $2, 'sleep', $3, now())`, [account.id, ask.from_id, dayOf(ctx.now())]);
    return reply.send(await overview(ctx, account));
  });

  // No thanks from the neighbour, or the owner taking an ask back: only while it is still an ask.
  app.post('/api/sleepovers/cancel', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const body = isObject(request.body) ? request.body : {};
    await ctx.db.query(`DELETE FROM sleepovers WHERE id = $1 AND state = 'asked' AND (to_id = $2 OR from_id = $2)`, [Number(body.id) || 0, account.id]);
    return reply.send(await overview(ctx, account));
  });

  // Home: once the morning comes, the owner's game brings the little home, with who it met and whose nest it was.
  app.post('/api/sleepovers/home', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    const row = (await ctx.db.query(
      `SELECT z.id, z.back_at, z.friend, z.host_pet, a.username AS host FROM sleepovers z JOIN accounts a ON a.id = z.to_id
        WHERE z.from_id = $1 AND z.state = 'staying'`, [account.id],
    )).rows[0];
    if (!row) return refuse(reply, 404, 'not_away', 'No little of yours is away on a sleepover.');
    if (ctx.now() < Number(row.back_at)) return refuse(reply, 409, 'not_yet', 'It is not morning yet. Your little comes home after a night away.');
    await ctx.db.query('DELETE FROM sleepovers WHERE id = $1', [row.id]);
    return reply.send({ host: row.host, friend: row.friend, pet: row.host_pet });
  });

  // Everything waiting has been seen.
  app.post('/api/marks/seen', async (request, reply) => {
    const account = await requireAccount(ctx, request, reply);
    if (!account) return reply;
    await ctx.db.query('UPDATE marks SET seen_at = now() WHERE to_id = $1 AND seen_at IS NULL', [account.id]);
    return reply.send(await overview(ctx, account));
  });
}
