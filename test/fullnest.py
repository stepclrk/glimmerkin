# A full nest kept clear (spec section 4.3.12) in a phone-sized headless browser, with a late-game save that has
# everything: the elder has its own chair in the sleeping nook once the rooms are open, and answers a tap there; the
# Glimmerkin leaves room around it; the party stands either side of it, where every one of them can be tapped; the
# Glimmerkin's and littles' bubbles take turns, the others waiting as glints a tap answers; the crest sits in the top
# panel and the rooms' names become small arrows once both rooms have been seen; two resting littles at most stay in
# a full nest and the rest go to the rooms, with no empty perch left, a face for each by the arrows, and one peeking in.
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

# Eight littles, two eggs, six elders, every decoration, all three builds, eight keepsakes, the rooms visited.
FULL = """() => { window.__fast = true; const r = RNG(5);
  S.littles = []; for (const k of Object.keys(KINDS)) S.littles.push(newLittle(k, r)); S.littles.push(newLittle('bloom', r)); S.littles.push(newLittle('tide', r));
  S.littles.forEach(l => l.xp = 400); S.party = S.littles.slice(0, 3).map(l => l.id);
  S.eggs = [{ hue: 30, t: Date.now(), warm: 0.5 }, { hue: 200, t: Date.now(), warm: 0.2, twin: true }];
  S.quests = 160; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.dust = 2640;
  Object.assign(S.pet, { rest: 100, belly: 80, joy: 80, xp: 99999, asleep: false });
  const E = (name, seed, form) => ({ name, seed, xp: 99999, diet: { [form]: 3 }, marks: [], form, tricks: [], born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 60 });
  S.gen = 4; S.elders = ['ember', 'bloom', 'tide', 'stone', 'gale', 'glow'].map((f, i) => E(['Ember', 'Moss', 'Wren', 'Cobble', 'Breeze', 'Lumen'][i], 111 * (i + 1), f));
  S.chimes = 8; S.toys = { ball: true, musicbox: true };
  S.decor = []; for (const b of BIOMES) S.decor.push('decor:lantern:' + b.id, 'decor:chime:' + b.id, 'decor:banner:' + b.id);
  S.reg.built = BIOMES.map(b => b.id); S.builds = ['mooring', 'observatory', 'tower'];
  S.keeps = BIOMES.map((b, i) => ({ b: b.id, i: i % 3, by: S.littles[i].name, at: localDay() }));
  S.rooms = { at: localDay(), seen: { store: true, nook: true } }; S.j.chimeTold = true;   // the nest's first tune has a toast of its own, which could land on a tap's
  afterLoad(); closeSheet(); rebuildHome(); }"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_timeout(800)
        ev = page.evaluate
        await ev(FULL); await page.wait_for_timeout(1200)
        await ev("() => { closeSheet(); ui.toast.classList.remove('on'); }")
        await page.wait_for_function("home.elder && home.elder.nook")
        await page.screenshot(path=os.path.join(SHOTS, 'fullnest-nest.png'))

        # 4. Littles fill the rooms: two resting littles at most stay in the nest; no empty perch is drawn; faces show
        # who is in each room; one peeks in now and then, and a tap on it goes to its room
        await page.wait_for_function("home.lits.filter(f => roomThere(f)).length >= 3", timeout=8000)
        rec('rooms', await ev("""() => ({ home: home.lits.filter(f => !S.party.includes(f.l.id) && !f.room).length, nook: roomLits(1).length, store: roomLits(-1).length,
          emptyPerch: home.perchDrawn.length !== new Set(home.lits.filter(f => f.perch >= 0 && !f.room).map(f => f.perch)).size || home.perchDrawn.length >= home.perches.filter(P => P.n).length, faces: home.roomFaces, away: home.lits.filter(f => roomThere(f)).length })"""))
        await ev("() => { home.peekT = 0; }"); await page.wait_for_function("home.peekAt", timeout=4000)
        await page.screenshot(path=os.path.join(SHOTS, 'fullnest-peek.png'))
        pk = await ev("() => ({ x: home.peekAt.x, y: home.peekAt.y, go: home.peekAt.go })")
        await page.mouse.click(pk['x'], pk['y']); await page.wait_for_timeout(200)
        rec('peek', await ev("(go) => ({ room: home.room, go })", pk['go']))
        await ev("() => roomGo(0, true)"); await page.wait_for_timeout(300)

        # 1. Room around the Glimmerkin
        rec('elder', await ev("() => ({ nook: home.elder.nook, inNook: elderInNook(), oldSpot: homeHit(elderSpot(home)) })"))
        rec('size', await ev("() => +(home.petS / home.baseS).toFixed(2)"))
        # 3. A tidy sky: the crest in the top panel, the rooms as small arrows once both have been seen
        rec('sky', await ev("() => ({ crestAt: home.crestAt, btn: !document.getElementById('btn-crest').hidden, arrows: home.roomBtns.map(b => [b.go, !!b.arrow]) })"))
        await ev("() => { S.rooms.seen.nook = false; }"); await page.wait_for_timeout(200)
        rec('names', await ev("() => home.roomBtns.map(b => [b.go, !!b.arrow])"))
        await ev("() => { S.rooms.seen.nook = true; }")
        # 2. One bubble at a time: of the Glimmerkin's wish, a little's wish, a game ask and an adventure ask, one shows
        await page.wait_for_function("home.glints && home.glints.length >= 2", timeout=5000)
        SHOWN = "() => ({ cur: home.btCur, shown: [home.bubble, home.lbubble, home.gbubble, home.abubble].filter(Boolean).length, glints: home.glints.map(g => g.k), kinds: [...new Set(home.btAsk.map(a => a.k))] })"
        rec('one bubble', await ev(SHOWN))
        await page.screenshot(path=os.path.join(SHOTS, 'fullnest-bubbles.png'))
        await ev("() => { home.btAt = T - 8; }"); await page.wait_for_timeout(300)
        rec('next turn', await ev(SHOWN))
        g = await ev("() => { const g = home.glints[0]; return { x: g.x, y: g.y, k: g.k }; }")
        await page.mouse.click(g['x'], g['y']); await page.wait_for_timeout(300)
        rec('glint tap', await ev("() => ({ sheet: !ui.sheet.hidden && document.querySelector('#sheet h2').textContent, cur: home.btCur })"))
        rec('glint k', g['k'])
        await ev("() => closeSheet()"); await page.wait_for_timeout(200)
        rec('after', await ev(SHOWN))
        await ev("() => { S.toys.ball = false; S.gask = null; S.lwish = null; S.awayNo = localDay(); }"); await page.wait_for_timeout(200)   # the ball rolls about the rim, and bubbles have their own turn (2): only the Glimmerkin here
        rec('party', await ev("""() => S.party.map((id, i) => { const f = litOf(id), sp = partySpot(home, i), h = f && homeHit({ x: f.x, y: f.y - home.baseS * 0.2 });
          const apart = [0, 1, 2].filter(j => j !== i).every(j => { const o = partySpot(home, j); return Math.hypot(o.x - sp.x, o.y - sp.y) > home.baseS * 0.55; });
          return { side: (Math.abs(sp.x - home.cx) > home.petS * 0.45 || sp.y > home.gy + home.ry * 0.5) && apart, hit: h && h.k === 'lit' && h.id === id, got: h }; })"""))
        await ev("() => { ui.toast.textContent = ''; roomGo(1); }")
        await page.wait_for_function("home.roomX === 1 && home.elderChair", timeout=4000)
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(SHOTS, 'fullnest-nook.png'))
        ch = await ev("() => ({ x: home.elderChair.x, y: home.elderChair.y })")
        await page.mouse.click(ch['x'], ch['y']); await page.wait_for_timeout(200)
        rec('chair tap', await ev("() => ({ toast: ui.toast.textContent, purr: home.elder.purr > 0 })"))
        await ev("() => roomGo(0, true)")
        # before the rooms open, the elder rests at the nest as it always did
        await ev("() => { S.quests = 15; }"); await page.wait_for_function("home.elder && !home.elder.nook && home.elder.x > 0")
        rec('rooms shut', await ev("() => ({ chair: !!home.elderChair, nook: elderInNook() })"))
        await ev("() => { S.quests = 160; }")
        rec('errors', errs)
        await b.close()

    R = RESULTS
    finish([
        ('the elder has a chair in the nook, not a cloud at the nest', R['elder']['nook'] and R['elder']['inNook'] and (R['elder']['oldSpot'] or {}).get('k') != 'elder'),
        ('the Mythic Glimmerkin is drawn at 0.96 of the nest\'s size', R['size'] == 0.96),
        ('every little in the party stands clear of the Glimmerkin and can be tapped', all(x['side'] and x['hit'] for x in R['party'])),
        ('a tap on the elder\'s chair names it and wakes it', 'elder' in R['chair tap']['toast'] and R['chair tap']['purr']),
        ('before the rooms open the elder stays at the nest', R['rooms shut'] == {'chair': False, 'nook': False}),
        ('one bubble shows at a time, the rest as glints', R['one bubble']['shown'] == 1 and len(R['one bubble']['glints']) == len(R['one bubble']['kinds']) - 1 and len(R['one bubble']['kinds']) >= 3),
        ('after its turn the next one shows', R['next turn']['shown'] == 1 and R['next turn']['cur'] != R['one bubble']['cur']),
        ('a tap on a glint opens what it asks, and it has the next turn', bool(R['glint tap']['sheet']) and R['glint tap']['cur'] == R['glint k'] and R['after']['cur'] == R['glint k']),
        ('the crest sits in the top panel, not over the nest', R['sky']['crestAt'] is None and R['sky']['btn']),
        ('the rooms are small arrows once both are seen, names before', R['sky']['arrows'] == [[-1, True], [1, True]] and R['names'] == [[-1, False], [1, False]]),
        ('a full nest keeps two resting littles at most, the rest in the rooms', R['rooms']['home'] <= 2 and R['rooms']['nook'] + R['rooms']['store'] >= 3 and R['rooms']['nook'] <= 4 and R['rooms']['store'] <= 3),
        ('no empty perch is drawn, and a face shows for each little in a room', not R['rooms']['emptyPerch'] and R['rooms']['faces'] == min(R['rooms']['away'], 8)),
        ('a little peeks in from a room, and a tap on it goes there', R['peek']['room'] == R['peek']['go'] and R['peek']['go'] in (-1, 1)),
        ('no errors', not R['errors'])])

asyncio.run(main())
