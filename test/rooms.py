# Rooms of the nest (spec section 4.3.7) in a phone-sized headless browser: the rooms open after sixteen quests; the
# rooms' names at the top of the nest take you there with a tap or a swipe from the name; in a room a swipe sideways
# or the name of the nest brings you back, as does the back button; a swipe across open sky in the nest is still a
# trick; the store shows a jar for each berry, the pot's treats and the keepsakes past the rim's eight, and keeps
# eighteen; resting littles wander to the rooms once one has been visited, never the party, and all come home when
# the Glimmerkin sleeps; a little in a hammock rocks when tapped; Feed from a room goes back to the nest; an older save
# loads.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        rec('old save', await ev("() => { delete S.rooms; afterLoad(); return S.rooms; }"))
        # five littles: three in the party, two resting
        await ev("""() => { closeSheet(); S.quests = 15; S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'rooms'); S.news = NEWS_V; S.pet.asleep = false; S.pet.rest = 100; S.eggs = [];
          const r = RNG(5); S.littles = ['ember', 'tide', 'stone', 'bloom', 'gale'].map(k => newLittle(k, r)); S.party = S.littles.slice(0, 3).map(l => l.id);
          S.offer = null; S.lwish = { day: localDay(), id: S.littles[0].id, k: 'visit', a: 'mossroot', done: true }; S.gask = { day: localDay(), id: S.littles[0].id, g: 'swap', done: true };
          S.pantry = { ember: 3, tide: 0, stone: 1, bloom: 2, gale: 0, glow: 5, star: 1 };
          S.keeps = []; for (let i = 0; i < 10; i++) S.keeps.push({ b: BIOMES[i % 6].id, i: Math.floor(i / 6), by: 'Pip', at: localDay() });
          S.pot = { known: ['jelly'], treats: { jelly: 2 }, next: {}, sel: [], cooked: 1, mush: 0 };
          window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; rebuildHome(); save(); }""")
        await page.wait_for_timeout(400)
        rec('locked', await ev("() => ({ open: roomsOpen(), btns: home.roomBtns.length })"))
        rec('unlock', await ev("() => { S.quests = 16; const due = takeUnlocks(); closeSheet(); return due.map(u => u.title); }"))
        rec('news', await ev("() => NEWS.some(n => n.v === 68 && n.title === 'Rooms of the nest' && n.need === 'rooms')"))
        await page.wait_for_function("home.roomBtns && home.roomBtns.length === 2")
        rec('nest names', await ev("() => home.roomBtns.map(b => b.go)"))
        rec('keep max before', await ev("() => keepMax()"))
        rec('rim', await ev("() => home.keepPos.length"))
        await page.screenshot(path=os.path.join(SHOTS, 'rooms-nest.png'))
        box = await (await page.query_selector('#stage')).bounding_box()
        async def click(pt): await page.mouse.click(box['x'] + pt['x'], box['y'] + pt['y'])
        async def swipe(x0, y0, x1, y1, steps=8):
            await page.mouse.move(box['x'] + x0, box['y'] + y0); await page.mouse.down()
            for i in range(1, steps + 1): await page.mouse.move(box['x'] + x0 + (x1 - x0) * i / steps, box['y'] + y0 + (y1 - y0) * i / steps); await page.wait_for_timeout(25)
            await page.mouse.up()
        btn = lambda go: "(() => { const b = home.roomBtns.find(b => b.go === %d); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; })()" % go

        # a tap on the sleeping nook's name: the nest slides aside, the nook's toast once, and littles may wander from now
        await click(await ev(btn(1)))
        await page.wait_for_function("home.room === 1 && home.roomX === 1", timeout=4000)
        rec('nook', await ev("() => ({ rooms: !!S.rooms && S.rooms.seen.nook === true, toast: __toasts.some(t => t.startsWith('The sleeping nook')), btns: home.roomBtns.map(b => b.go), hammocks: home.nookHits.length, max: keepMax() })"))
        # the wrong way does nothing; a swipe right goes back to the nest
        await swipe(300, 420, 120, 430); await page.wait_for_timeout(300)
        rec('nook wrong way', await ev("() => home.room"))
        await swipe(100, 420, 300, 430)
        await page.wait_for_function("home.room === 0 && home.roomX === 0", timeout=4000)
        rec('nook back', await ev("() => home.room"))

        # a swipe from the store's name towards the middle opens the store
        s0 = await ev(btn(-1)); await swipe(s0['x'], s0['y'], s0['x'] + 140, s0['y'] + 10)
        await page.wait_for_function("home.room === -1 && home.roomX === -1", timeout=4000)
        await page.wait_for_timeout(200)
        store = rec('store', await ev("() => ({ jars: home.storeHits.filter(h => h.k === 'jar').length, keeps: home.storeHits.filter(h => h.k === 'keep').map(h => h.i), treats: home.storeHits.filter(h => h.k === 'treat').map(h => h.id), seen: S.rooms.seen.store === true, btns: home.roomBtns.map(b => b.go) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'rooms-store.png'))
        await click(await ev("(() => { const h = home.storeHits.find(h => h.k === 'jar' && h.el === 'glow'); return { x: h.x, y: h.y }; })()")); await page.wait_for_timeout(200)
        await click(await ev("(() => { const h = home.storeHits.find(h => h.k === 'keep' && h.i === 9); return { x: h.x, y: h.y }; })()")); await page.wait_for_timeout(200)
        await click(await ev("(() => { const h = home.storeHits.find(h => h.k === 'treat'); return { x: h.x, y: h.y }; })()")); await page.wait_for_timeout(200)
        rec('store taps', await ev("() => ({ jar: __toasts.some(t => t.startsWith('Glowdrop: 5 in the pantry')), keep: __toasts.some(t => t.includes('found by Pip')), treat: __toasts.some(t => t.startsWith('Glowdrop jelly.')) })"))
        # the back button steps back to the nest
        await ev("() => backStep()")
        await page.wait_for_function("home.room === 0 && home.roomX === 0", timeout=4000)
        rec('back button', await ev("() => ({ room: home.room, busy: backBusy() })"))

        # a swipe across open sky in the nest is still a trick, and stays in the nest
        sky = await ev("() => ({ x: home.cx, y: home.gy - home.petS * 1.6 })")
        await page.wait_for_function("!home.pa.trick", timeout=4000)
        await swipe(sky['x'] - 90, sky['y'], sky['x'] + 90, sky['y'] + 6, 11); await page.wait_for_timeout(150)
        rec('trick', await ev("() => ({ k: home.pa.trick && home.pa.trick.k, room: home.room })"))

        # wandering: find a slot that sends the second resting little to the nook and the first to the store
        slot = rec('slot', await ev("""() => { const [a, b] = S.littles.slice(3); for (let s = 1; s < 5000; s++) if (roomRoll(a, s) === -1 && roomRoll(b, s) === 1) { window.roomSlot = () => s; return s; } return null; }"""))
        # wait for these two in their rooms: the real clock's slot may already have sent two others away
        await page.wait_for_function("roomLits(-1).map(f => f.l.id) + '' === S.littles[3].id && roomLits(1).map(f => f.l.id) + '' === S.littles[4].id", timeout=4000)
        rec('wander', await ev("() => ({ store: roomLits(-1).map(f => f.l.id) + '' === S.littles[3].id, nook: roomLits(1).map(f => f.l.id) + '' === S.littles[4].id, party: home.lits.filter(f => S.party.includes(f.l.id)).every(f => !f.room) })"))
        await page.wait_for_function("home.lits.filter(f => f.room).every(f => f.x < -home.baseS * 0.5 || f.x > VW + home.baseS * 0.5)", timeout=6000)
        rec('away not tapped', await ev("() => { const f = litOf(S.littles[4].id), h = homeHit({ x: f.hx, y: f.hy - home.baseS * 0.2 }); return !h || h.id !== f.l.id; }"))
        await click(await ev(btn(1)))
        await page.wait_for_function("home.room === 1 && home.roomX === 1", timeout=4000); await page.wait_for_timeout(200)
        await page.screenshot(path=os.path.join(SHOTS, 'rooms-nook.png'))
        await click(await ev("(() => { const h = home.nookHits.find(h => h.id); return { x: h.x, y: h.y }; })()")); await page.wait_for_timeout(200)
        rec('rock', await ev("() => ({ rock: home.nookRock[0] > 0, toast: __toasts.some(t => t.endsWith('is napping. The hammock rocks gently.')) })"))
        # Feed from a room goes back to the nest with the tray open
        await page.click('[data-act=feed]')
        await page.wait_for_function("home.room === 0 && home.roomX === 0", timeout=4000)
        rec('feed', await ev("() => ({ room: home.room, tray: !ui.tray.hidden })"))
        await ev("() => { ui.tray.hidden = true; }")
        # bedtime: everyone comes home to the pile
        await ev("() => { S.pet.asleep = true; }"); await page.wait_for_timeout(300)
        rec('asleep', await ev("() => home.lits.every(f => !f.room)"))
        await ev("() => { S.pet.asleep = false; }")
        # a past rim keepsake goes to the store's shelf
        await ev("() => { S.offer = { id: S.littles[0].id, b: 'stonesong', i: 2 }; acceptKeep(); }")
        rec('past rim', await ev("() => ({ n: S.keeps.length, toast: __toasts.some(t => t.endsWith('It goes on a shelf in the store.')) })"))
        # kept across a reload
        await ev("() => saveLocal()"); await page.reload(); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        rec('reload', await ev("() => ({ rooms: !!S.rooms && S.rooms.seen.store && S.rooms.seen.nook, room: home.room })"))
        await b.close()

    R = RESULTS
    finish([
        ('an older save loads with no rooms visited', R['old save'] is None),
        ('the rooms are shut before sixteen quests', R['locked'] == {'open': False, 'btns': 0}),
        ('the sixteenth quest opens them with a sheet', R['unlock'] == ['Rooms of the nest']),
        ('What\'s new tells of them', R['news']),
        ('the nest names the store to the left and the nook to the right', R['nest names'] == [-1, 1]),
        ('eight keepsakes until the store is visited, eight on the rim', R['keep max before'] == 8 and R['rim'] == 8),
        ('a tap on the nook\'s name goes there, and names the nest', R['nook']['rooms'] and R['nook']['toast'] and R['nook']['btns'] == [0] and R['nook']['hammocks'] == 4 and R['nook']['max'] == 18),
        ('a swipe the wrong way stays in the nook', R['nook wrong way'] == 1),
        ('a swipe right goes back to the nest', R['nook back'] == 0),
        ('a swipe from the store\'s name opens the store', store['seen'] and store['btns'] == [0]),
        ('the store has eight jars, the two keepsakes past the rim and the treat', store['jars'] == 8 and store['keeps'] == [8, 9] and store['treats'] == ['jelly']),
        ('a jar, a keepsake and a treat in the store each say what they are', R['store taps'] == {'jar': True, 'keep': True, 'treat': True}),
        ('the back button goes from a room to the nest', R['back button'] == {'room': 0, 'busy': False}),
        ('a swipe across open sky is still a trick', R['trick'] == {'k': 'roll', 'room': 0}),
        ('resting littles wander to the store and the nook, never the party', R['slot'] is not None and R['wander'] == {'store': True, 'nook': True, 'party': True}),
        ('a little away is not tapped in the nest', R['away not tapped']),
        ('a tap on a hammock rocks the little napping in it', R['rock'] == {'rock': True, 'toast': True}),
        ('Feed in a room goes back to the nest and opens the tray', R['feed'] == {'room': 0, 'tray': True}),
        ('everyone comes home when the Glimmerkin sleeps', R['asleep']),
        ('a keepsake past the rim goes to the store', R['past rim'] == {'n': 11, 'toast': True}),
        ('the rooms visited are kept, and a reload starts in the nest', R['reload'] == {'rooms': True, 'room': 0}),
        ('no page errors', not errs or print(errs)),
    ])

asyncio.run(main())
