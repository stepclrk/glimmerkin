# More little games (spec 4.3.3): two games for every kind of little, and games that can end early.
# Each game: its frame, its moves in the browser, how it ends early or on time, and its results. Also: a little whose
# kind has two games asks for the one it has played less, and its sheet offers both.
import os, pathlib, tempfile, asyncio
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "dist" / "index.html").as_uri()           # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
R = {}
def rec(label, value):
    print(label, value); R[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)

SETUP = """() => { window.__fast = true; closeSheet(); const r = RNG(5); for (const k of Object.keys(KINDS)) if (!S.littles.some(l => l.kind === k)) S.littles.push(newLittle(k, r));
  S.littles = S.littles.slice(0, 6); S.quests = 12; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false; S.pet.joy = 40; S.gask = null; S.j.games = {}; afterLoad(); closeSheet(); }"""
FRAME = "() => ({ name: document.querySelector('#q-name').textContent, sub: document.querySelector('#q-biome').textContent, rule: document.querySelector('#q-rule').textContent, count: document.querySelector('#q-shards').textContent })"
START = "(o) => { startGame(o[0], S.littles.find(l => l.kind === o[1]), false); }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_timeout(600)
        ev = page.evaluate
        await ev(SETUP)

        async def start(gid, kind):
            await ev(START, [gid, kind]); await page.wait_for_function("(g) => scene === 'bonus' && BW && BW.gid === g", arg=gid, timeout=5000)
        async def results(gid):
            await page.wait_for_function("(g) => BW && BW.over && !!S.j.games[g] && !ui.sheet.hidden", arg=gid, timeout=15000)
            out = await ev("(g) => ({ text: ui.sheet.innerText.slice(0, 200), n: S.j.games[g].n, best: S.j.games[g].best })", gid)
            await page.click('#sheet [data-do="ok"]'); await page.wait_for_function("scene === 'home'", timeout=5000)
            return out

        # every kind's games: a Cinderkit's sheet offers its own
        rec('ember card', await ev("() => { const l = S.littles.find(l => l.kind === 'ember'); openLittle(l.id); const out = [...ui.sheet.querySelectorAll('[data-do=\"game\"]')].map(e => e.dataset.id); closeSheet(); return out; }"))

        # Ember Bounce: the leaf follows a finger, a tap sends the spark, a brick burns, fog takes two touches, a caged
        # little is freed, a spark past the leaf is lost, and losing the third ends the game
        await start('bounce', 'ember')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-1-bounce.png'))
        bo = {'frame': await ev(FRAME)}
        bo['rule'] = await ev("() => { openGameRule(); const t = ui.sheet.innerText; closeSheet(); return t; }")
        # the spark sends itself after 1.6 seconds held (0.4 at test speed): hold it back while the leaf is checked
        pt = await ev("() => { BW.heldT = -60; return { x: GAMES.bounce.X(BW, 0.3), y: GAMES.bounce.Y(BW, BOUNCE.py - 0.2) }; }")
        await page.mouse.move(pt['x'], pt['y']); await page.mouse.down(); await page.mouse.move(pt['x'] + 60, pt['y'], steps=4); await page.mouse.up()
        bo['leaf'] = await ev("() => ({ px: BW.s.px, held: BW.s.held })")
        await page.mouse.click(pt['x'], pt['y']); await page.wait_for_timeout(100)
        bo['sent'] = await ev("() => ({ held: BW.s.held, vy: BW.s.vy, played: BW.played })")
        # a spark rising into a bramble, then into fog, then into the cage
        HIT = "(v) => { const s = BW.s, C = BOUNCE.cols; s.g.fill(0); s.g[0] = 1; s.g[4 * C + 3] = v; s.x = 3.5 / C; s.y = BOUNCE.top + 6 * BOUNCE.bh; s.vx = 0; s.vy = -s.sp; s.held = false; s.px = 3.5 / C; return s.score; }"
        sc0 = await ev(HIT, 1); await page.wait_for_function("(n) => BW.s.score > n", arg=sc0, timeout=4000)
        bo['burn'] = await ev("() => ({ score: BW.s.score, cell: BW.s.g[4 * BOUNCE.cols + 3] })")
        sc1 = await ev(HIT, 3); await page.wait_for_function("() => BW.s.g[4 * BOUNCE.cols + 3] !== 3", timeout=4000)
        bo['fog'] = await ev("(n) => ({ cell: BW.s.g[4 * BOUNCE.cols + 3], same: BW.s.score === n })", sc1)
        await ev(HIT, 5); await page.wait_for_function("() => BW.s.freed > 0", timeout=4000)
        bo['freed'] = await ev("() => BW.s.freed")
        # three sparks fall past the leaf
        DROP = "() => { const s = BW.s; s.held = false; s.x = 0.5; s.y = BOUNCE.py + 0.05; s.vx = 0; s.vy = s.sp; s.px = 0.12; }"
        await ev(DROP); await page.wait_for_function("() => BW.s.sparks === 2", timeout=4000)
        bo['lost'] = await ev("() => ({ sparks: BW.s.sparks, held: BW.s.held, count: document.querySelector('#q-shards').textContent })")
        await ev(DROP); await page.wait_for_function("() => BW.s.sparks === 1", timeout=4000)
        await ev(DROP)
        bo['end'] = await results('bounce')
        rec('bounce', bo)

        # Kite Tail: a swipe steers the kite (never straight back), a ribbon makes the tail longer, three of one colour
        # make a gust, and flying into the tail ends the game
        await start('kite', 'gale')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-2-kite.png'))
        ki = {'frame': await ev(FRAME)}
        c0 = await ev("() => GAMES.kite.mid(BW, 4, 6)")
        await page.mouse.move(c0['x'], c0['y']); await page.mouse.down(); await page.mouse.move(c0['x'] + 60, c0['y'], steps=4); await page.mouse.up()
        ki['right'] = await ev("() => ({ turns: BW.s.turns.map(d => d.join()), played: BW.played })")
        await page.mouse.move(c0['x'], c0['y']); await page.mouse.down(); await page.mouse.move(c0['x'] - 60, c0['y'], steps=4); await page.mouse.up()
        ki['back'] = await ev("() => ({ dir: BW.s.dir.join(), turns: BW.s.turns.map(d => d.join()) })")
        # three red ribbons laid in the kite's way
        await ev("() => { const s = BW.s; s.turns = []; s.dir = [0, -1]; s.body = [[4, 8], [4, 9], [4, 10]]; s.cols = [null, 'tide', 'bloom']; s.clouds = []; s.ribbon = { x: 4, y: 7, c: 'ember' }; s.run = 0; s.last = null; BW.go = true; BW.stepT = 0; }")
        for y in (6, 5):
            await page.wait_for_function("() => BW.s.caught >= 1", timeout=4000) if y == 6 else None   # the new ribbon can land anywhere, row 7 too
            await ev("(y) => { BW.s.ribbon = { x: 4, y, c: 'ember' }; }", y)
            await page.wait_for_function("(y) => BW.s.body[0][1] <= y", arg=y, timeout=4000)
        await page.wait_for_timeout(50)
        ki['gust'] = await ev("() => ({ caught: BW.s.caught, gusts: BW.s.gusts, score: BW.s.score, tail: BW.s.body.length - 1, count: document.querySelector('#q-shards').textContent })")
        # turn back into the tail: down is not allowed, so right, down, left
        await ev("() => { const s = BW.s; s.ribbon = { x: 0, y: 0, c: 'gale' }; s.turns = [[1, 0], [0, 1]]; }")
        await page.wait_for_function("() => BW.s.turns.length === 0", timeout=4000); await ev("() => kiteTurn(BW.s, [-1, 0])")
        ki['end'] = await results('kite')
        ki['over'] = await ev("() => null")
        rec('kite', ki)

        # Peekaboo: two the same stay found, two that differ cost a miss and hide, the cheeky one swaps once, a cleared
        # round brings a bigger one with misses back, and the last miss ends the game
        await start('peek', 'glow')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-3-peek.png'))
        pk = {'frame': await ev(FRAME)}
        async def tap(k):
            m = await ev("(k) => GAMES.peek.mid(BW, k)", k); await page.mouse.click(m['x'], m['y']); await page.wait_for_timeout(60)
        pair = await ev("() => { const c = BW.s.cards, a = 0, b = c.findIndex((q, k) => k && q.f === c[0].f); return [a, b]; }")
        await tap(pair[0]); await tap(pair[1])
        pk['pair'] = await ev("() => ({ found: BW.s.found, done: BW.s.cards.filter(q => q.done).length, played: BW.played })")
        # a miss, with the cheeky face made one of the two
        miss = await ev("() => { const c = BW.s.cards, a = c.findIndex(q => !q.done), b = c.findIndex((q, k) => k !== a && !q.done && q.f !== c[a].f); BW.s.cheeky = c[a].f; BW.s.swapped = false; return [a, b]; }")
        await tap(miss[0]); await tap(miss[1])
        pk['miss'] = await ev("() => ({ misses: BW.s.misses, count: document.querySelector('#q-shards').textContent })")
        await page.wait_for_function("() => !BW.wait", timeout=4000)
        pk['hid'] = await ev("() => ({ up: BW.s.cards.filter(q => q.up).length, swapped: BW.s.swapped, hint: document.querySelector('#q-hint').textContent })")
        # clear the round: the next is bigger, with misses back
        await ev("() => { const s = BW.s; s.cards.forEach(q => { if (!q.done) { q.done = true; } }); const k = s.cards.findIndex((q, j) => j && q.f === s.cards[0].f); s.cards[0].done = false; s.cards[k].done = false; s.found = 5; }")
        last = await ev("() => { const s = BW.s, a = s.cards.findIndex(q => !q.done); return [a, s.cards.findIndex((q, k) => k !== a && !q.done)]; }")
        await tap(last[0]); await tap(last[1])
        await page.wait_for_function("() => BW.s.round === 1", timeout=4000)
        pk['round2'] = await ev("() => ({ n: BW.s.cards.length, misses: BW.s.misses, found: BW.s.found })")
        # run out of misses
        await ev("() => { BW.s.misses = 1; }")
        miss = await ev("() => { const c = BW.s.cards, a = 0, b = c.findIndex((q, k) => k && q.f !== c[0].f); return [a, b]; }")
        await tap(miss[0]); await tap(miss[1])
        pk['end'] = await results('peek')
        # clearing the third round finishes the game
        await start('peek', 'glow')
        await ev("() => { const s = BW.s; s.round = 2; peekDeal(s); GAMES.peek.deal(BW); s.cards.forEach(q => { q.done = true; }); const k = s.cards.findIndex((q, j) => j && q.f === s.cards[0].f); s.cards[0].done = false; s.cards[k].done = false; s.found = 23; }")
        last = await ev("() => { const s = BW.s, a = s.cards.findIndex(q => !q.done); return [a, s.cards.findIndex((q, k) => k !== a && !q.done)]; }")
        await tap(last[0]); await tap(last[1])
        pk['won'] = {'hint': await ev("() => document.querySelector('#q-hint').textContent")}
        pk['won'].update(await results('peek'))
        rec('peek', pk)

        # Seed to Starfruit: a swipe slides and grows two of a kind, a swipe that moves nothing does nothing, two
        # starfruits burst, a weed wilts after two grow beside it, and a full bed with no swipe ends the game
        await start('merge', 'bloom')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-4-merge.png'))
        mg = {'frame': await ev(FRAME)}
        async def swipe(dx, dy):
            m = await ev("() => GAMES.merge.pos(BW, 5)")
            await page.mouse.move(m['x'], m['y']); await page.mouse.down(); await page.mouse.move(m['x'] + dx, m['y'] + dy, steps=4); await page.mouse.up()
            await page.wait_for_function("() => !BW.anim", timeout=4000)
        await ev("() => { const s = BW.s; s.g.fill(0); s.g[0] = 1; s.g[3] = 1; s.score = 0; }")
        await swipe(-80, 0)
        mg['grow'] = await ev("() => ({ first: BW.s.g[0], count: BW.s.g.filter(v => v > 0).length, score: BW.s.score, played: BW.played })")
        await ev("() => { const s = BW.s; s.g.fill(0); s.g[0] = 2; }")
        await swipe(-80, 0)
        mg['nothing'] = await ev("() => ({ g0: BW.s.g[0], count: BW.s.g.filter(v => v > 0).length, hint: document.querySelector('#q-hint').textContent })")
        await ev("() => { const s = BW.s; s.g.fill(0); s.g[0] = 6; s.g[1] = 6; s.g[4] = MERGE.WEED; s.hits = { 4: 1 }; s.score = 0; }")
        await swipe(-80, 0)
        mg['burst'] = await ev("() => ({ g0: BW.s.g[0], weed: BW.s.g[4], score: BW.s.score, bursts: BW.s.bursts })")
        # a bed with no swipe left: the next seed fills the last bed and ends it
        await ev("() => { const s = BW.s; s.g = [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 3, 4, 5, 0]; s.r = { pick: a => a[0], chance: () => true }; }")
        await swipe(80, 0)
        mg['end'] = await results('merge')
        rec('merge', mg)

        # two games for a kind: a Cinderkit asks for the one it has played less, and its sheet offers both
        rec('ember two', await ev("() => { const l = S.littles.find(l => l.kind === 'ember'); S.lwish = null; S.j.games = { bounce: { n: 3, best: 1 } }; S.gask = null; const keep = S.littles; S.littles = [l]; ensureGameAsk(); const g = S.gask.g; S.littles = keep; S.gask = null; S.j.games = {}; openLittle(l.id); const cards = [...ui.sheet.querySelectorAll('[data-do=\"game\"]')].map(e => e.dataset.id); closeSheet(); return { g, cards }; }"))
        # Gloom Peek: a tap calms a gloom, a boop on a little costs two seconds, five slips end the game
        await start('whack', 'ember')
        wh = {'frame': await ev(FRAME)}
        await ev("() => { BW.go = true; BW.plan = [{ t: 0, h: 4, who: 'gloom', up: 999 }, { t: 0, h: 0, who: 'little', up: 999 }]; BW.st = [0, 0]; BW.clock = 0.5; }")
        await page.wait_for_timeout(200)
        await page.screenshot(path=os.path.join(SHOTS, 'games2-5-whack.png'))
        g = await ev("() => { const m = GAMES.whack.hole(BW, 4), s = Math.min(BW.cw * 0.5, BW.ch * 0.6); return { x: m.x, y: m.y - s * 0.5 }; }")
        await page.mouse.click(g['x'], g['y']); await page.wait_for_timeout(60)
        wh['calm'] = await ev("() => ({ score: BW.score, st: BW.st[0], played: BW.played })")
        l = await ev("() => { const m = GAMES.whack.hole(BW, 0), s = Math.min(BW.cw * 0.5, BW.ch * 0.6); return { x: m.x, y: m.y - s * 0.5 }; }")
        await page.mouse.click(l['x'], l['y']); await page.wait_for_timeout(60)
        wh['boop'] = await ev("() => ({ lost: BW.lost, score: BW.score, hint: document.querySelector('#q-hint').textContent })")
        await ev("() => { BW.plan = [0, 1, 2, 3, 4].map(h => ({ t: BW.clock, h, who: 'gloom', up: 0.05 })); BW.st = BW.plan.map(() => 0); }")
        wh['end'] = await results('whack')
        rec('whack', wh)

        # Pebble Putt: pulling back and letting go rolls the pebble the other way, it drops into the burrow, a pond puts
        # it back with a stroke more, and two holes picked up end the round
        await start('putt', 'stone')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-6-putt.png'))
        pu = {'frame': await ev(FRAME), 'par': await ev("() => BW.course.par")}
        b0 = await ev("() => ({ x: GAMES.putt.X(BW, BW.at.x), y: GAMES.putt.Y(BW, BW.at.y), ax: BW.at.x, ay: BW.at.y })")
        await page.mouse.move(b0['x'], b0['y']); await page.mouse.down(); await page.mouse.move(b0['x'], b0['y'] + 40, steps=4); await page.mouse.up()
        await page.wait_for_function("() => !BW.roll", timeout=6000)
        pu['shot'] = await ev("(o) => ({ strokes: BW.strokes, dy: BW.at.y - o.ay, played: BW.played })", b0)
        # a gentle roll straight into the burrow
        b1 = await ev("() => { const h = BW.course; h.bumps = []; for (const [dx, dy] of [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]]) { const x = h.cup[0] + dx, y = h.cup[1] + dy; if (puttAt(h, x, y) === '.' && puttAt(h, x + dx * 0.4, y + dy * 0.4) === '.') { BW.at = { x, y }; return { x: GAMES.putt.X(BW, x), y: GAMES.putt.Y(BW, y), dx, dy }; } } return null; }")
        await page.mouse.move(b1['x'], b1['y']); await page.mouse.down(); await page.mouse.move(b1['x'] + b1['dx'] * 33, b1['y'] + b1['dy'] * 33, steps=3); await page.mouse.up()
        await page.wait_for_function("() => BW.cards.length === 1 || (BW.strokes === 2 && !BW.roll)", timeout=6000)
        pu['sunk'] = await ev("() => ({ sunk: BW.sunk, cards: BW.cards.slice(), score: BW.score })")
        await page.wait_for_function("() => BW.n === 1", timeout=6000)
        pu['next'] = await ev("() => ({ n: BW.n, strokes: BW.strokes, count: document.querySelector('#q-shards').textContent })")
        # into a pond: back where the shot began, a stroke more
        await ev("() => { const h = BW.course, C = PUTT.cols, x = Math.floor(BW.at.x), y = Math.floor(BW.at.y) - 1; h.t[y * C + x] = '~'; h.bumps = []; }")
        b2 = await ev("() => ({ x: GAMES.putt.X(BW, BW.at.x), y: GAMES.putt.Y(BW, BW.at.y), ax: BW.at.x, ay: BW.at.y })")
        await page.mouse.move(b2['x'], b2['y']); await page.mouse.down(); await page.mouse.move(b2['x'], b2['y'] + 30, steps=3); await page.mouse.up()
        await page.wait_for_function("() => !BW.roll", timeout=6000)
        pu['pond'] = await ev("(o) => ({ strokes: BW.strokes, back: Math.abs(BW.at.x - o.ax) < 1e-6 && Math.abs(BW.at.y - o.ay) < 1e-6, hint: document.querySelector('#q-hint').textContent })", b2)
        # two holes picked up end the round
        await ev("() => { BW.strokes = BW.course.par + PUTT.over; }")
        await page.wait_for_function("() => BW.n === 2", timeout=6000)
        await ev("() => { BW.strokes = BW.course.par + PUTT.over; }")
        pu['end'] = await results('putt')
        rec('putt', pu)

        # Brook Hop: a tap hops forward, a swipe hops sideways or back, logs carry the little, a burrow takes it home,
        # open water is a splash, four home start a faster crossing with a gloom, and the third splash ends the game
        await start('hop', 'tide')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-7-hop.png'))
        ho = {'frame': await ev(FRAME)}
        # still water: a log from bank to bank in every lane, so the moves can be checked where they land
        STILL = "() => { const s = BW.s; for (const row of HOP.water) s.lanes[row] = { row, dir: 1, speed: 0, L: 20, plats: [{ x0: HOP.track / 2, len: HOP.cols, kind: 'log', ph: 0 }] }; s.row = HOP.rows - 1; s.x = HOP.cols / 2; }"
        await ev(STILL)
        mid = await ev("() => ({ x: GAMES.hop.X(BW, HOP.cols / 2), y: GAMES.hop.Y(BW, HOP.rows - 2) })")
        await page.mouse.click(mid['x'], mid['y']); await page.wait_for_timeout(80)
        ho['tap'] = await ev("() => ({ row: BW.s.row, x: BW.s.x, played: BW.played })")
        await page.mouse.move(mid['x'], mid['y']); await page.mouse.down(); await page.mouse.move(mid['x'] + 50, mid['y'], steps=4); await page.mouse.up(); await page.wait_for_timeout(80)
        ho['right'] = await ev("() => ({ row: BW.s.row, x: BW.s.x })")
        # from the last lane, a hop up lands in the nearest empty burrow
        await ev("() => { BW.s.row = 1; BW.s.x = 3.0; }")
        await page.mouse.move(mid['x'], mid['y']); await page.mouse.down(); await page.mouse.move(mid['x'], mid['y'] - 50, steps=4); await page.mouse.up(); await page.wait_for_timeout(80)
        ho['home'] = await ev("() => ({ homes: BW.s.homes.slice(), home: BW.s.home, row: BW.s.row, hint: document.querySelector('#q-hint').textContent })")
        # open water: a splash, back to the near bank
        await ev("() => { BW.s.lanes[HOP.rows - 2].plats = [{ x0: 0, len: 1, kind: 'log', ph: 0 }]; BW.s.row = HOP.rows - 1; BW.s.x = HOP.cols / 2; }")
        await page.mouse.click(mid['x'], mid['y']); await page.wait_for_timeout(80)
        ho['splash'] = await ev("() => ({ splashes: BW.s.splashes, row: BW.s.row, over: BW.s.over, hint: document.querySelector('#q-hint').textContent })")
        # the fourth burrow filled: a new crossing, faster, with a gloom on a log
        sp0 = await ev("() => Math.max(...Object.values(BW.s.lanes).map(l => l.speed))")
        await ev("() => { const s = BW.s; s.lanes = hopLanes(s.seed, 0); for (const row of HOP.water) s.lanes[row].speed = 0; s.lanes[1].plats = [{ x0: HOP.track / 2, len: HOP.cols, kind: 'log', ph: 0 }]; s.homes = [true, true, true, false]; s.row = 1; s.x = 7.5; }")
        await page.mouse.move(mid['x'], mid['y']); await page.mouse.down(); await page.mouse.move(mid['x'], mid['y'] - 50, steps=4); await page.mouse.up(); await page.wait_for_timeout(80)
        ho['cross'] = await ev("() => ({ cross: BW.s.cross, homes: BW.s.homes.filter(Boolean).length, home: BW.s.home, gloom: Object.values(BW.s.lanes).some(l => l.gloom !== undefined), count: document.querySelector('#q-shards').textContent, moving: Object.values(BW.s.lanes).every(l => l.speed > 0) })")
        # two more splashes end the game
        SPLASH = "() => { const s = BW.s; s.lanes[HOP.rows - 2] = { row: HOP.rows - 2, dir: 1, speed: 0, L: 20, plats: [] }; s.row = HOP.rows - 1; s.x = HOP.cols / 2; }"
        await ev(SPLASH); await page.mouse.click(mid['x'], mid['y']); await page.wait_for_function("() => BW.s.splashes === 2", timeout=4000)
        await ev(SPLASH); await page.mouse.click(mid['x'], mid['y'])
        ho['end'] = await results('hop')
        # four home on the second crossing finish the game
        await start('hop', 'tide')
        await ev("() => { const s = BW.s; s.cross = 1; s.lanes = hopLanes(s.seed, 1); s.lanes[1] = { row: 1, dir: 1, speed: 0, L: 20, plats: [{ x0: HOP.track / 2, len: HOP.cols, kind: 'log', ph: 0 }] }; s.homes = [true, true, false, true]; s.home = 7; s.row = 1; s.x = 5.5; BW.go = true; }")
        await page.mouse.move(mid['x'], mid['y']); await page.mouse.down(); await page.mouse.move(mid['x'], mid['y'] - 50, steps=4); await page.mouse.up(); await page.wait_for_timeout(80)
        ho['won'] = await ev("() => ({ won: BW.s.won, over: BW.s.over, home: BW.s.home, hint: document.querySelector('#q-hint').textContent })")
        ho['won']['end'] = await results('hop')
        rec('hop', ho)

        # What the Wind Moved: a tap on a change rings it on either picture, a wrong tap costs three seconds, a change
        # found does nothing more, five found bring another gust with more time, and the clock ends the game
        await start('diff', 'gale')
        await page.screenshot(path=os.path.join(SHOTS, 'games2-8-diff.png'))
        wi = {'frame': await ev(FRAME), 'who': await ev("() => BW.before.filter(o => o.k === 'who').length")}
        AT = "(o) => { const ch = BW.changes[o[0]]; return { x: BW.px + ch.x * BW.k, y: BW.py[o[1]] + ch.y * BW.k }; }"
        p0 = await ev(AT, [0, 1]); await page.mouse.click(p0['x'], p0['y']); await page.wait_for_timeout(60)
        wi['after'] = await ev("() => ({ found: BW.found.slice(), score: BW.score, played: BW.played })")
        p1 = await ev(AT, [1, 0]); await page.mouse.click(p1['x'], p1['y']); await page.wait_for_timeout(60)
        wi['before'] = await ev("() => ({ found: BW.found.slice(), score: BW.score })")
        far = await ev("() => { for (let y = 0.05; y < WIND.tall - 0.03; y += 0.02) for (let x = 0.05; x < 0.95; x += 0.02) if (BW.changes.every(c => Math.hypot(c.x - x, c.y - y) > WIND.hit * 1.5)) return { x: BW.px + x * BW.k, y: BW.py[1] + y * BW.k }; return null; }")
        await page.mouse.click(far['x'], far['y']); await page.wait_for_timeout(60)
        wi['wrong'] = await ev("() => ({ lost: BW.lost, score: BW.score, hint: document.querySelector('#q-hint').textContent })")
        await page.mouse.click(p0['x'], p0['y']); await page.wait_for_timeout(60)
        wi['again'] = await ev("() => ({ lost: BW.lost, score: BW.score })")
        for i in (2, 3, 4):
            pi = await ev(AT, [i, 1]); await page.mouse.click(pi['x'], pi['y']); await page.wait_for_timeout(60)
        wi['five'] = await ev("() => ({ score: BW.score, extra: BW.extra, hint: document.querySelector('#q-hint').textContent })")
        await page.wait_for_function("() => BW.n === 1", timeout=5000)
        wi['next'] = await ev("() => ({ found: BW.found.filter(Boolean).length, changes: BW.changes.length })")
        await ev("() => { BW.clock = WIND.secs + BW.extra; }")
        wi['end'] = await results('diff')
        # spotting all of the third gust finishes the game
        await start('diff', 'gale')
        await ev("() => { BW.go = true; BW.n = 2; GAMES.diff.picture(BW); BW.score = 10; }")
        for i in range(5):
            pi = await ev(AT, [i, 1]); await page.mouse.click(pi['x'], pi['y']); await page.wait_for_timeout(60)
        wi['won'] = await ev("() => ({ hint: document.querySelector('#q-hint').textContent, done: !!BW.done, n: BW.n })")
        wi['won']['end'] = await results('diff')
        rec('diff', wi)

        await b.close()

    bo = R['bounce']
    checks = [
        ('a Cinderkit\'s sheet offers its game', 'bounce' in R['ember card']),
        ('Ember Bounce has its frame', bo['frame']['name'] == 'Ember Bounce' and bo['frame']['rule'] == 'Bounce' and bo['frame']['count'] == '3 sparks left' and bo['frame']['sub'].startswith('A game with')),
        ('its rule says how it ends', 'three sparks have fallen' in bo['rule'] and 'is ever lost' in bo['rule']),
        ('the leaf follows a finger and the spark waits on it', bo['leaf']['px'] > 0.35 and bo['leaf']['held']),
        ('a tap sends the spark up', not bo['sent']['held'] and bo['sent']['vy'] < 0 and bo['sent']['played']),
        ('the spark burns a bramble', bo['burn']['score'] >= 1 and bo['burn']['cell'] == 0),
        ('gloom fog takes two touches', bo['fog']['cell'] == 4 and bo['fog']['same']),
        ('a caged little is freed', bo['freed'] >= 1),
        ('a spark past the leaf is lost, and the next waits', bo['lost']['sparks'] == 2 and bo['lost']['held'] and bo['lost']['count'] == '2 sparks left'),
        ('the third spark lost ends the game with its score', 'Ember Bounce' in bo['end']['text'] and 'burned' in bo['end']['text'] and bo['end']['n'] == 1 and bo['end']['best'] >= 2),
        ('Kite Tail has its frame', R['kite']['frame']['name'] == 'Kite Tail' and R['kite']['frame']['rule'] == 'Steer' and R['kite']['frame']['count'] == 'Tail 2'),
        ('a swipe steers the kite', R['kite']['right']['turns'] == ['1,0'] and R['kite']['right']['played']),
        ('it cannot turn straight back', R['kite']['back']['dir'] != '-1,0' and '-1,0' not in R['kite']['back']['turns']),
        ('ribbons grow the tail, and three of one colour make a gust', R['kite']['gust']['caught'] == 3 and R['kite']['gust']['gusts'] == 1 and R['kite']['gust']['score'] == 5 and R['kite']['gust']['tail'] == 5 and R['kite']['gust']['count'] == 'Tail 5'),
        ('flying into the tail ends Kite Tail with its score', 'Kite Tail' in R['kite']['end']['text'] and 'score of 5' in R['kite']['end']['text'] and R['kite']['end']['best'] == 5),
        ('Peekaboo has its frame', R['peek']['frame']['name'] == 'Peekaboo' and R['peek']['frame']['rule'] == 'Pairs' and R['peek']['frame']['count'] == '10 misses left'),
        ('two the same stay found', R['peek']['pair']['found'] == 1 and R['peek']['pair']['done'] == 2 and R['peek']['pair']['played']),
        ('two that differ cost a miss', R['peek']['miss']['misses'] == 9 and R['peek']['miss']['count'] == '9 misses left'),
        ('they hide again, and the cheeky one swaps places', R['peek']['hid']['up'] == 0 and R['peek']['hid']['swapped'] and 'cheeky' in R['peek']['hid']['hint']),
        ('a round cleared brings a bigger one with misses back', R['peek']['round2']['n'] == 16 and R['peek']['round2']['misses'] == 10 and R['peek']['round2']['found'] == 6),
        ('the last miss ends Peekaboo with its score', 'Peekaboo' in R['peek']['end']['text'] and '6 pairs found' in R['peek']['end']['text'] and R['peek']['end']['best'] == 6),
        ('Seed to Starfruit has its frame', R['merge']['frame']['name'] == 'Seed to Starfruit' and R['merge']['frame']['rule'] == 'Merge' and R['merge']['frame']['count'] == 'Score 0'),
        ('two seeds that meet grow into a sprout, and a new seed comes up', R['merge']['grow']['first'] == 2 and R['merge']['grow']['count'] == 2 and R['merge']['grow']['score'] == 4 and R['merge']['grow']['played']),
        ('a swipe that moves nothing does nothing', R['merge']['nothing']['g0'] == 2 and R['merge']['nothing']['count'] == 1 and 'Nothing can slide' in R['merge']['nothing']['hint']),
        ('two starfruits burst, and the weed beside them wilts at its second', R['merge']['burst']['score'] == 128 and R['merge']['burst']['bursts'] == 1 and R['merge']['burst']['weed'] != -1),
        ('no swipe left ends Seed to Starfruit with its score', 'Seed to Starfruit' in R['merge']['end']['text'] and R['merge']['end']['n'] == 1),
        ('a little with two games asks for the one it has played less', R['ember two']['g'] == 'whack'),
        ('its sheet offers both its games', R['ember two']['cards'] == ['bounce', 'whack']),
        ('Gloom Peek has its frame', R['whack']['frame']['name'] == 'Gloom Peek' and R['whack']['frame']['rule'] == 'Calm' and R['whack']['frame']['count'] == '0:60 left'),
        ('a tap calms a gloom', R['whack']['calm']['score'] == 1 and R['whack']['calm']['st'] == 1 and R['whack']['calm']['played']),
        ('booping a little costs two seconds', R['whack']['boop']['lost'] == 2 and R['whack']['boop']['score'] == 1 and 'two seconds' in R['whack']['boop']['hint'].lower()),
        ('five glooms slipping away end Gloom Peek with its score', '1 gloom calmed' in R['whack']['end']['text'] and R['whack']['end']['best'] == 1),
        ('Pebble Putt has its frame', R['putt']['frame']['name'] == 'Pebble Putt' and R['putt']['frame']['rule'] == 'Putt' and R['putt']['frame']['count'] == 'Hole 1 of 6' and R['putt']['par'] >= 2),
        ('pulling back rolls the pebble the other way', R['putt']['shot']['strokes'] == 1 and R['putt']['shot']['dy'] < -0.3 and R['putt']['shot']['played']),
        ('a gentle roll drops into the burrow and scores', R['putt']['sunk']['sunk'] and len(R['putt']['sunk']['cards']) == 1 and R['putt']['sunk']['score'] >= 1),
        ('the next hole follows', R['putt']['next']['n'] == 1 and R['putt']['next']['strokes'] == 0 and R['putt']['next']['count'] == 'Hole 2 of 6'),
        ('a pond puts the pebble back with a stroke more', R['putt']['pond']['strokes'] == 2 and R['putt']['pond']['back'] and 'pond' in R['putt']['pond']['hint']),
        ('two holes picked up end Pebble Putt with its score', 'Pebble Putt' in R['putt']['end']['text'] and 'over 3 holes' in R['putt']['end']['text']),
        ('Brook Hop has its frame', R['hop']['frame']['name'] == 'Brook Hop' and R['hop']['frame']['rule'] == 'Hop' and R['hop']['frame']['count'] == 'Crossing 1 of 2'),
        ('a tap hops forward onto a log', R['hop']['tap']['row'] == 6 and R['hop']['tap']['played']),
        ('a swipe hops sideways', R['hop']['right']['row'] == 6 and abs(R['hop']['right']['x'] - R['hop']['tap']['x'] - 1) < 0.01),
        ('a hop up from the last lane lands in the nearest burrow', R['hop']['home']['homes'] == [False, True, False, False] and R['hop']['home']['home'] == 1 and R['hop']['home']['row'] == 7 and 'Home' in R['hop']['home']['hint']),
        ('open water is a splash, back to the near bank', R['hop']['splash']['splashes'] == 1 and R['hop']['splash']['row'] == 7 and not R['hop']['splash']['over'] and '2 splashes left' in R['hop']['splash']['hint']),
        ('four home start the second, faster crossing with a gloom', R['hop']['cross']['cross'] == 1 and R['hop']['cross']['homes'] == 0 and R['hop']['cross']['home'] == 2 and R['hop']['cross']['gloom'] and R['hop']['cross']['count'] == 'Crossing 2 of 2' and R['hop']['cross']['moving']),
        ('the third splash ends Brook Hop with its score', 'Brook Hop' in R['hop']['end']['text'] and '2 littles home' in R['hop']['end']['text'] and R['hop']['end']['best'] == 2),
        ('What the Wind Moved has its frame', R['diff']['frame']['name'] == 'What the Wind Moved' and R['diff']['frame']['rule'] == 'Spot' and R['diff']['frame']['count'] == '1:00 left' and R['diff']['who'] >= 2),
        ('a tap on a change in the after picture finds it', R['diff']['after']['found'][0] and R['diff']['after']['score'] == 1 and R['diff']['after']['played']),
        ('a tap on the before picture finds one too', R['diff']['before']['found'][1] and R['diff']['before']['score'] == 2),
        ('a wrong tap costs three seconds', R['diff']['wrong']['lost'] == 3 and R['diff']['wrong']['score'] == 2 and 'three seconds' in R['diff']['wrong']['hint'].lower()),
        ('a change already found does nothing more', R['diff']['again']['lost'] == 3 and R['diff']['again']['score'] == 2),
        ('five found bring the next gust with twenty seconds more', R['diff']['five']['score'] == 5 and R['diff']['five']['extra'] == 20 and 'next gust' in R['diff']['five']['hint'] and R['diff']['next']['found'] == 0 and R['diff']['next']['changes'] == 5),
        ('the clock ends What the Wind Moved with its score', 'What the Wind Moved' in R['diff']['end']['text'] and '5 changes spotted' in R['diff']['end']['text'] and R['diff']['end']['best'] == 5),
        ('clearing the third round finishes Peekaboo', 'All three rounds' in R['peek']['won']['hint'] and '24 pairs found' in R['peek']['won']['text']),
        ('four home on the second crossing finish Brook Hop', R['hop']['won']['won'] and R['hop']['won']['over'] and R['hop']['won']['home'] == 8 and 'Both crossings' in R['hop']['won']['hint'] and '8 littles home, 2 crossings done' in R['hop']['won']['end']['text']),
        ('spotting all of the third gust finishes What the Wind Moved', R['diff']['won']['done'] and R['diff']['won']['n'] == 2 and 'All three gusts' in R['diff']['won']['hint'] and '15 changes spotted' in R['diff']['won']['end']['text']),
        ('no errors', not errs),
    ]
    if errs: print('errors:', errs[:5])
    finish(checks)

asyncio.run(main())
