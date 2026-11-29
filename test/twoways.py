# Two ways out (spec section 4.4.20) in a phone-sized headless browser: none before the twelfth quest, then the unlock
# sheet; the quick portal drawn near the start, asleep until the star shards are in and saying so once; going home by it
# with a normal bright finish; and going home by the far portal of such a world with the bright finish doubled.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4420; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
FIND = """() => { for (let s = 1; s < 4000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'realm', name: 'Forking Vale' };
  const w = questWorld(P, partyLittles()); if (w.quick && !w.cells.some(c => c.enemy && c.enemy.walk) && !w.rollers) return P; } return null; }"""
START = """P => { closeSheet(); S.pet.rest = 100; startQuest(P); Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; __toasts.length = 0; }"""
NEXT_TO = """k => { const w = Q.world, x = k % w.W, y = (k - x) / w.W; for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w.W && b < w.H && passable(w, a, b, Q) && !w.cells[b * w.W + a].quick) { w.cells[b * w.W + a].item = null; Q.px = a; Q.py = b; Q.fx = a; Q.fy = b; return; } } }"""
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
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'twoways'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        await ev("() => { S.quests = 20; }")
        P = await ev(FIND)
        rec('before', await ev("P => { S.quests = 11; return { open: twoWaysOpen(), quick: !!questWorld(P, partyLittles()).quick }; }", P))
        rec('unlock', await ev("() => { S.quests = 12; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))

        # the quick portal: asleep until the shards are in, and it says so once
        await ev("() => { S.quests = 20; S.j.twoTold = 0; }")
        await ev(START, P)
        await page.wait_for_timeout(900)
        rec('told', await ev("() => __toasts.filter(t => t.startsWith('Two ways out')).length"))
        qk = await ev("() => Q.world.quick.y * Q.world.W + Q.world.quick.x")
        await ev(NEXT_TO, qk); await page.wait_for_timeout(200)
        await ev(TAP, qk)
        await page.wait_for_function("k => Q.py * Q.world.W + Q.px === k && !Q.walking", arg=qk, timeout=8000)
        rec('asleep', await ev("() => ({ done: Q.done, toast: __toasts.filter(t => t.startsWith('A quick way home')).length })"))
        await page.screenshot(path=os.path.join(SHOTS, 'twoways-1.png'))
        # home by the quick portal: an ordinary bright finish
        await ev(NEXT_TO, qk); await ev("() => { Q.loot.shards = Q.world.need; Q.lits.forEach(f => { f.sp = 2; }); updateQuestHud(); }")
        await page.wait_for_timeout(200)
        await ev(TAP, qk)
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=15000)
        rec('quick home', await ev("() => { const t = ui.sheet.textContent; return { bright: /Bright finish: \\d+ sparks left over, worth (\\d+) stardust\\./.exec(t) && /worth (\\d+) stardust\\./.exec(t)[1], doubled: t.includes('doubled') }; }"))
        # home by the far portal of such a world: doubled
        await ev("() => closeSheet()")
        await ev(START, P)
        ek = await ev("() => Q.world.exit.y * Q.world.W + Q.world.exit.x")
        await ev(NEXT_TO, ek); await ev("() => { Q.loot.shards = Q.world.need; Q.lits.forEach(f => { f.sp = 2; }); updateQuestHud(); }")
        await page.wait_for_timeout(200)
        await ev(TAP, ek)
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=15000)
        rec('far home', await ev("() => { const t = ui.sheet.textContent; return { doubled: t.includes('doubled for taking the far way'), worth: (/worth (\\d+) stardust, doubled/.exec(t) || [])[1] }; }"))
        rec('older save', await ev("() => { delete S.j.twoTold; afterLoad(); return S.j.twoTold; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    n = 2 * 2   # two littles with two sparks each
    finish([
        ('no two ways out before the twelfth quest', R['before'] == {'open': False, 'quick': False}),
        ('the unlock sheet tells of two ways out', 'Two ways out' in R['unlock']),
        ('the first world with two ways says so', R['told'] == 1),
        ('the quick portal sleeps until the star shards are in, and says so', not R['asleep']['done'] and R['asleep']['toast'] == 1),
        ('home by the quick portal pays the usual bright finish', R['quick home']['bright'] == str(n * 2) and not R['quick home']['doubled']),
        ('home by the far portal pays it doubled', R['far home']['doubled'] and R['far home']['worth'] == str(n * 4)),
        ('an older save loads', R['older save'] == 0),
        ('no script errors', not errs),
    ])

asyncio.run(main())
