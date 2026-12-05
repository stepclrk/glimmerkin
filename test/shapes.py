# Shaped worlds (spec section 4.4.30) in a phone-sized headless browser: none before the ninth quest, then the unlock
# sheet; about half the portals shaped and every shape coming up, never a wild world; the card and the top of the quest
# naming the shape; nothing drawn or walkable outside the outline; a shaped world finished through its portal; and an
# older save's portals, which have no shape, still opening.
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
# many rolls of the portals, at a time of the test's own for each: how many are shaped, which shapes, and any on a wild world
ROLLS = """n => { const out = { shaped: 0, all: 0, ids: {}, wild: 0 }, now = Date.now; let t = 1700000000000;
  for (let i = 0; i < n; i++) { Date.now = () => t; t += 3600e3 * 4; rollPortals(true);
    for (const o of S.portals.list) { out.all++; if (o.shape) { out.shaped++; out.ids[o.shape] = 1; if (o.size === 'wild') out.wild++; } } }
  Date.now = now; out.ids = Object.keys(out.ids).sort(); return out; }"""
# a portal of the test's own whose world keeps the shape asked for
FIND = """id => { for (let s = 1; s < 4000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'vale', shape: id, name: 'The Shaped Vale' };
  const w = questWorld(P, partyLittles()); if (w.shape === id && !w.rollers && !w.cells.some(c => c.enemy && c.enemy.walk)) return P; } return null; }"""
START = """P => { closeSheet(); S.pet.rest = 100; startQuest(P); __toasts.length = 0; }"""
# what the world is made of: its outline against the shape's own, and whether anything lies in the open air
LOOK = """() => { const w = Q.world, S0 = SHAPES[w.shape]; let air = 0, wrong = 0, busy = 0, rooms = 0;
  w.cells.forEach((c, k) => { const x = k % w.W, y = (k - x) / w.W; if (c.out) air++; if (!!c.out === S0.in(x, y)) wrong++;
    if (c.out && (c.t !== 'wall' || Object.keys(c).some(f => f !== 't' && f !== 'out' && c[f]))) busy++; if (!c.out && x % 2 === 0 && y % 2 === 0 && c.t !== 'wall') rooms++; });
  return { shape: w.shape, W: w.W, H: w.H, air, wrong, busy, rooms, label: document.querySelector('#q-biome').textContent, fits: Q.ox >= 0 && Q.ox + w.W * Q.ts <= innerWidth && !Q.scroll }; }"""
# the colour drawn in the middle of an open-air tile and of a wall inside the outline, on the still picture under the quest
PIXELS = """() => { const w = Q.world, c = Q.stat.getContext('2d'), px = k => { const x = k % w.W, y = (k - x) / w.W, d = c.getImageData(Math.round((Q.ox + (x + 0.5) * Q.ts) * DPR), Math.round((Q.oy + (y + 0.5) * Q.ts) * DPR), 1, 1).data; return d[0] + d[1] + d[2]; };
  const air = w.cells.map((c, k) => k).filter(k => w.cells[k].out), bg = c.getImageData(2, Math.round((Q.oy + w.H * Q.ts / 2) * DPR), 1, 1).data;
  const far = air.filter(k => { const x = k % w.W, y = (k - x) / w.W; return [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([dx, dy]) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= w.W || b >= w.H || w.cells[b * w.W + a].out; }); });
  return { far: far.length, plain: far.filter(k => Math.abs(px(k) - (bg[0] + bg[1] + bg[2])) < 60).length }; }"""
TAP = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); }"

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
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'shapes'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          const r = RNG(5); for (const k of ['bloom', 'tide', 'stone']) if (!S.littles.some(l => l.kind === k)) S.littles.push(newLittle(k, r));
          S.party = ['bloom', 'tide', 'stone'].map(k => S.littles.find(l => l.kind === k).id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        # before the ninth quest: no shapes; then the unlock sheet
        rec('before', await ev("n => { S.quests = 8; return (" + ROLLS + ")(n); }", 30))
        rec('unlock', await ev("() => { S.quests = 9; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))
        rec('news', await ev("() => { const n = NEWS.find(x => x.title === 'Shaped worlds'); return n && { v: n.v, need: n.need }; }"))
        # from then on: about half, every shape, and never a wild world (the journey's third region offers one)
        rec('after', await ev("n => { S.quests = 20; return (" + ROLLS + ")(n); }", 120))
        rec('wilds', await ev("n => { S.quests = 20; S.reg = S.reg || {}; const was = S.reg.i; S.reg.i = 3; const o = (" + ROLLS + ")(n); const wild = S.portals.list.some(p => p.size === 'wild'); S.reg.i = was; return { wild, shapedWild: o.wild, onWild: S.portals.list.filter(p => p.size === 'wild' && p.shape).length }; }", 60))
        # the card names the shape
        rec('card', await ev("""() => { let t = 1700000000000; const now = Date.now; for (let i = 0; i < 200; i++) { Date.now = () => t; t += 3600e3 * 4; rollPortals(true); if (S.portals.list.some(o => o.shape === 'round')) break; } Date.now = now; S.portals.at = Date.now();
          openQuestSheet(); const el = [...ui.sheet.querySelectorAll('button.card')].find(b => /Round world/.test(b.textContent)); const t2 = el ? el.textContent : ''; closeSheet(); return t2; }"""))
        # each shape in turn: the outline, the top of the quest, nothing in the open air
        looks = {}
        for sid in ['round', 'ring', 'hourglass', 'diamond', 'peak']:
            P = await ev(FIND, sid)
            await ev(START, P); await page.wait_for_timeout(500)
            looks[sid] = await ev(LOOK); looks[sid]['pixels'] = await ev(PIXELS)
            await ev("() => { ui.toast.classList.remove('on'); }"); await page.wait_for_timeout(250)
            await page.screenshot(path=os.path.join(SHOTS, 'shapes-' + sid + '.png'))
        rec('looks', looks)
        # a tap in the open air does nothing; then a shaped world is finished through its portal
        P = await ev(FIND, 'ring')
        await ev(START, P); await page.wait_for_timeout(300)
        air = await ev("() => Q.world.cells.findIndex(c => c.out)")
        before = await ev("() => [Q.px, Q.py]")
        await ev(TAP, air); await page.wait_for_timeout(500)
        rec('open air', await ev("b => ({ moved: Q.px !== b[0] || Q.py !== b[1], sheet: !ui.sheet.hidden })", before))
        await ev("() => { Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; Q.bridgeOpen = true; Q.bogSeen = null; Q.doorLv = 1; Q.loot.shards = Q.world.need; updateQuestHud(); }")
        ek = await ev("() => Q.world.exit.y * Q.world.W + Q.world.exit.x")
        for _ in range(12):
            await ev(TAP, ek)
            try:
                await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=4000); break
            except Exception:
                pass
        rec('finished', await ev("() => !ui.sheet.hidden && ui.sheet.querySelector('h2') ? ui.sheet.querySelector('h2').textContent : ''"))
        await ev("() => closeSheet()")
        # an older save: portals rolled before shapes have none, and still open as the worlds they were (a great world's
        # outline comes with its size, so the check takes a portal that is not one)
        rec('older save', await ev("() => { S.portals.list.forEach(o => { delete o.shape; }); afterLoad(); const w = questWorld(S.portals.list.find(o => o.size !== 'great' && !o.rare) || S.portals.list[0], partyLittles()); return { shape: w.shape || null, cells: w.cells.length, out: w.cells.filter(c => c.out).length }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    L = R['looks']
    size = {'round': (9, 9), 'ring': (9, 9), 'hourglass': (9, 9), 'diamond': (9, 9), 'peak': (9, 11)}
    finish([
        ('no shaped worlds before the ninth quest', R['before']['shaped'] == 0 and R['before']['all'] == 90),
        ('the unlock sheet tells of shaped worlds', 'Shaped worlds' in R['unlock']),
        ('what\'s new tells of them to players who have them', R['news'] == {'v': 87, 'need': 'shapes'}),
        ('about half the portals are shaped', 0.35 < R['after']['shaped'] / R['after']['all'] < 0.65),
        ('every shape comes up', R['after']['ids'] == ['diamond', 'hourglass', 'peak', 'ring', 'round']),
        ('a wild world is never shaped', R['wilds']['wild'] and R['wilds']['shapedWild'] == 0 and R['wilds']['onWild'] == 0),
        ('the card names the shape', 'Round world' in R['card'] and '3 star shards' in R['card']),
        ('each world has its shape\'s outline', all(L[s]['shape'] == s and (L[s]['W'], L[s]['H']) == size[s] and L[s]['wrong'] == 0 and L[s]['air'] > 0 for s in L)),
        ('nothing is set in the open air, and every room is part of the maze', all(L[s]['busy'] == 0 and L[s]['rooms'] >= 13 for s in L)),
        ('the top of the quest names the shape', all((s.capitalize() + ' world') in L[s]['label'] for s in L)),
        ('a shaped world fits the screen without scrolling', all(L[s]['fits'] for s in L)),
        ('the open air is drawn as plain sky', all(L[s]['pixels']['far'] > 0 and L[s]['pixels']['plain'] == L[s]['pixels']['far'] for s in ['hourglass', 'diamond', 'peak'])),
        ('a tap in the open air does nothing', R['open air'] == {'moved': False, 'sheet': False}),
        ('a shaped world is finished through its portal', R['finished'] == 'Through the portal'),
        ('an older save\'s portals open as plain worlds', R['older save']['shape'] is None and R['older save']['out'] == 0),
        ('no script errors', not errs),
    ])

asyncio.run(main())
