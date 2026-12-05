# Great worlds (spec section 4.4.32) in a phone-sized headless browser: none before the thirteenth quest, then the
# unlock sheet; now and then one portal on offer, never a wild one and never two; the card and the top of the quest
# naming it; fifteen by nineteen with an outline of its own, the view following across and down, the map in the top
# panel, a fire to rest by; a tap in the open air doing nothing; and a great world finished through its portal.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4431; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
ROLLS = """n => { const out = { offers: 0, great: 0, two: 0, shaped: 0, wildGreat: 0 }, now = Date.now; let t = 1700000000000;
  for (let i = 0; i < n; i++) { Date.now = () => t; t += 3600e3 * 4; rollPortals(true); out.offers++;
    const g = S.portals.list.filter(o => o.size === 'great'); if (g.length) out.great++; if (g.length > 1) out.two++; if (g.some(o => o.shape)) out.shaped++; }
  Date.now = now; return out; }"""
START = """P => { closeSheet(); S.pet.rest = 100; startQuest(P); __toasts.length = 0; }"""
TAP = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); }"
LOOK = """() => { const w = Q.world, G = greatShape(w.seed); let air = 0, wrong = 0, busy = 0, rooms = 0;
  w.cells.forEach((c, k) => { const x = k % w.W, y = (k - x) / w.W; if (c.out) air++; if (!!c.out === G.in(x, y)) wrong++;
    if (c.out && (c.t !== 'wall' || Object.keys(c).some(f => f !== 't' && f !== 'out' && c[f]))) busy++; if (!c.out && x % 2 === 0 && y % 2 === 0 && c.t !== 'wall') rooms++; });
  const map = document.querySelector('#q-map');
  return { shape: w.shape, W: w.W, H: w.H, need: w.need, air, wrong, busy, rooms, parts: G.parts, rest: !!w.rest, scroll: !!Q.scroll, spanX: Q.scroll ? Q.scroll.spanX > 0 : false, spanY: Q.scroll ? Q.scroll.spanY > 0 : false,
    label: document.querySelector('#q-biome').textContent, map: !map.hidden, mapW: map.offsetWidth, mapH: map.offsetHeight, startLow: w.start.y > w.H / 2 }; }"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'great'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          const r = RNG(5); for (const k of ['bloom', 'tide', 'stone']) if (!S.littles.some(l => l.kind === k)) S.littles.push(newLittle(k, r));
          S.party = ['bloom', 'tide', 'stone'].map(k => S.littles.find(l => l.kind === k).id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        rec('before', await ev("n => { S.quests = 12; return (" + ROLLS + ")(n); }", 60))
        rec('unlock', await ev("() => { S.quests = 13; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))
        rec('news', await ev("() => { const n = NEWS.find(x => x.title === 'Great worlds'); return n && { v: n.v, need: n.need }; }"))
        rec('after', await ev("n => { S.quests = 20; return (" + ROLLS + ")(n); }", 300))
        rec('wilds', await ev("n => { S.quests = 20; S.reg = S.reg || {}; const was = S.reg.i; S.reg.i = 3; let both = 0, wild = 0, now = Date.now, t = 1700000000000; for (let i = 0; i < n; i++) { Date.now = () => t; t += 3600e3 * 4; rollPortals(true); const L = S.portals.list; if (L.some(o => o.size === 'wild')) wild++; if (L.some(o => o.size === 'wild') && L.some(o => o.size === 'great')) both++; } Date.now = now; S.reg.i = was; return { wild, both }; }", 120))
        rec('card', await ev("""() => { let t = 1700000000000; const now = Date.now; for (let i = 0; i < 300; i++) { Date.now = () => t; t += 3600e3 * 4; rollPortals(true); if (S.portals.list.some(o => o.size === 'great')) break; } Date.now = now; S.portals.at = Date.now();
          openQuestSheet(); const el = [...ui.sheet.querySelectorAll('button.card')].find(b => /Great world/.test(b.textContent)); const t2 = el ? el.textContent : ''; closeSheet(); return t2; }"""))
        # three great worlds: the outline, the size, the view, the map, the fire
        looks = []
        for seed in [4242, 777, 90210]:
            await ev(START, {'seed': seed, 'biome': ['mossroot', 'emberfall', 'tidehollow'][len(looks)], 'size': 'great', 'name': 'The Great Hollow'}); await page.wait_for_timeout(500)
            looks.append(await ev(LOOK))
            await ev("() => { ui.toast.classList.remove('on'); }"); await page.wait_for_timeout(250)
            await page.screenshot(path=os.path.join(SHOTS, 'great-' + str(len(looks)) + '.png'))
        rec('looks', looks)
        rec('outlines differ', await ev("() => new Set([4242, 777, 90210, 5, 6, 7].map(s => { const G = greatShape(s); let o = ''; for (let y = 0; y < G.H; y += 2) for (let x = 0; x < G.W; x += 2) o += G.in(x, y) ? 1 : 0; return o; })).size"))
        # the view follows the Glimmerkin to the far end; a tap in the open air does nothing
        v0 = await ev("() => ({ cx: Q.scroll.cx, cy: Q.scroll.cy })")
        air = await ev("() => Q.world.cells.findIndex(c => c.out)")
        before = await ev("() => [Q.px, Q.py]")
        if air >= 0:
            await ev(TAP, air); await page.wait_for_timeout(400)
        rec('open air', await ev("a => ({ found: a[2] >= 0, moved: Q.px !== a[0] || Q.py !== a[1], sheet: !ui.sheet.hidden })", before + [air]))
        await ev("() => { Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; Q.bridgeOpen = true; Q.bogSeen = null; Q.doorLv = 1; Q.loot.shards = Q.world.need; updateQuestHud(); }")
        ek = await ev("() => Q.world.exit.y * Q.world.W + Q.world.exit.x")
        await ev("k => walkTo(k)", ek)
        try:
            await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=60000)
        except Exception:
            pass
        rec('finished', await ev("v => ({ sheet: !ui.sheet.hidden && ui.sheet.querySelector('h2') ? ui.sheet.querySelector('h2').textContent : '', moved: !Q || !Q.scroll || Q.scroll.cy !== v.cy || Q.scroll.cx !== v.cx })", v0))
        await ev("() => closeSheet()")
        rec('older save', await ev("() => { afterLoad(); const w = questWorld({ seed: 4242, biome: 'mossroot', size: 'vale', name: 'A' }, partyLittles()); return { W: w.W, H: w.H, shape: w.shape || null }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    L, A = R['looks'], R['after']
    finish([
        ('no great worlds before the thirteenth quest', R['before']['great'] == 0 and R['before']['offers'] == 60),
        ('the unlock sheet tells of great worlds', 'Great worlds' in R['unlock']),
        ('what\'s new tells of them to players who have them', R['news'] == {'v': 89, 'need': 'great'}),
        ('now and then an offer has a great world, never two', 0.2 < A['great'] / A['offers'] < 0.55 and A['two'] == 0),
        ('a great world has no other shape', A['shaped'] == 0),
        ('a wild world is never great, and both can be on offer', R['wilds']['wild'] == 120 and R['wilds']['both'] > 0),
        ('the card names it and its five star shards', 'Great world' in R['card'] and '5 star shards' in R['card']),
        ('fifteen by nineteen, five star shards, a fire to rest by', all(x['shape'] == 'great' and (x['W'], x['H'], x['need']) == (15, 19, 5) and x['rest'] for x in L)),
        ('each has the outline its seed gives, with open air round it', all(x['wrong'] == 0 and x['air'] > 40 and x['busy'] == 0 and 42 <= x['rooms'] <= 58 for x in L)),
        ('outlines differ from world to world', R['outlines differ'] >= 5),
        ('the view scrolls across and down, and the start is at the foot', all(x['scroll'] and x['spanX'] and x['spanY'] and x['startLow'] for x in L)),
        ('the top names it and shows the map, no bigger than a wild world\'s', all('Great world' in x['label'] and x['map'] and x['mapW'] <= 70 and x['mapH'] <= 86 for x in L)),
        ('a tap in the open air does nothing', R['open air'] == {'found': True, 'moved': False, 'sheet': False}),
        ('a great world is finished through its portal, the view following', R['finished'] == {'sheet': 'Through the portal', 'moved': True}),
        ('other worlds are as they were', R['older save'] == {'W': 7, 'H': 7, 'shape': None}),
        ('no errors in the page', not errs),
    ])
asyncio.run(main())
