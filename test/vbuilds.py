# Village builds (spec section 4.4.22) in a phone-sized headless browser: the Builds button in the village; buying a
# build with stardust, and refused when short; each drawn in the village and used by a tap: the well once a day for
# Rest, the bandstand once a day for Joy, the workshop a tool once a week, the bakery selling known recipes' treats.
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
ELDER = "(name, seed, form) => ({ name, seed, xp: 99999, diet: { [form]: 3 }, marks: [], form, tricks: [], born: 1, done: 2, quests: 40 })"
CLICK = "sel => { const b = ui.sheet.querySelector(sel); if (!b || b.matches(':disabled,.locked')) return false; b.click(); return true; }"
TAP = "id => { const s = VL.spots.find(s => s.kind === 'build' && s.id === id); if (!s) return false; villageTap({ x: s.x, y: s.y }); return true; }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 2; S.elders = [mk('Ember', 111, 'ember')]; afterLoad(); S.dust = 260; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }", ELDER)
        await ev("() => enterVillage()")
        await page.wait_for_timeout(300)
        await page.click('#bar-village [data-v="builds"]')
        rec('sheet', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, buys: [...ui.sheet.querySelectorAll('[data-do=buy]')].map(b => [b.dataset.id, b.matches(':disabled,.locked')]) })"))
        # buy the well and the bakery; the workshop is then too dear
        await ev(CLICK, '[data-do=buy][data-id=well]')
        await ev(CLICK, '[data-do=buy][data-id=bakery]')
        rec('bought', await ev("() => ({ dust: S.dust, builds: S.village.builds.slice(), shop: ui.sheet.querySelector('[data-do=buy][data-id=workshop]').matches(':disabled,.locked') })"))
        rec('refused', await ev("() => { const d = S.dust; sheetHandlers.buy({ id: 'workshop' }); return { dust: S.dust, has: vbuilt('workshop') }; }"))
        await ev("() => closeSheet()")
        await page.wait_for_timeout(300)
        rec('drawn', await ev("() => VL.spots.filter(s => s.kind === 'build').map(s => s.id)"))
        await page.screenshot(path=os.path.join(SHOTS, 'vbuilds-1.png'))
        # the well: Rest up by 30 once a day
        await ev("() => { S.pet.rest = 20; }")
        await ev(TAP, 'well')
        a = await ev("() => Math.round(S.pet.rest)")
        await ev(TAP, 'well')
        rec('well', {'first': a, 'again': await ev("() => Math.round(S.pet.rest)"), 'toast': await ev("() => __toasts.slice(-1)[0]")})
        # the bakery sells treats from known recipes
        await ev("() => { ensurePot(); S.pot.known = ['jelly', 'pie']; S.dust = 100; }")
        await ev(TAP, 'bakery')
        rec('bakery', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, items: [...ui.sheet.querySelectorAll('[data-do=buy]')].map(b => b.dataset.id) })"))
        d0 = await ev("() => S.dust")
        await ev(CLICK, '[data-do=buy][data-id=pie]')
        rec('baked', await ev("d => ({ spent: d - S.dust, pie: S.pot.treats.pie })", d0))
        await ev("() => closeSheet()")
        # the workshop and bandstand, given stardust
        await ev("() => { S.dust = 500; ['workshop', 'bandstand'].forEach(id => { S.dust -= VBUILDS[id].price; S.village.builds.push(id); }); }")
        await ev("() => { leaveVillage(); enterVillage(); }")
        await page.wait_for_timeout(300)
        t0 = await ev("() => Object.values(S.tools).reduce((a, b) => a + b, 0)")
        await ev(TAP, 'workshop'); await ev(TAP, 'workshop')
        rec('workshop', await ev("t => ({ made: Object.values(S.tools).reduce((a, b) => a + b, 0) - t, lantern: S.tools.lantern || 0, toast: __toasts.slice(-1)[0] })", t0))
        await ev("() => { S.pet.joy = 10; }")
        await ev(TAP, 'bandstand')
        rec('band', await ev("() => Math.round(S.pet.joy)"))
        await page.screenshot(path=os.path.join(SHOTS, 'vbuilds-2.png'))
        # a new day: the well again; a new week: the workshop again
        rec('next day', await ev("() => { S.village.used.well = localDay() - 1; S.village.used.shop = shopWeek() - 1; S.pet.rest = 0; useBuild('well'); useBuild('workshop'); return { rest: Math.round(S.pet.rest), made: S.village.made }; }"))
        rec('older save', await ev("() => { delete S.village.builds; delete S.village.used; afterLoad(); ensureVBuilds(); return { b: S.village.builds, u: S.village.used }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('the village has a Builds sheet with all four builds', R['sheet']['h2'] == 'Village builds' and [x[0] for x in R['sheet']['buys']] == ['well', 'bakery', 'workshop', 'bandstand']),
        ('builds are bought with stardust', R['bought']['dust'] == 10 and R['bought']['builds'] == ['well', 'bakery'] and R['bought']['shop']),
        ('a build too dear is refused', R['refused'] == {'dust': 10, 'has': False}),
        ('bought builds stand in the village', R['drawn'] == ['well', 'bakery']),
        ('the well gives Rest once a day', R['well']['first'] == 50 and R['well']['again'] == 50 and 'tomorrow' in R['well']['toast']),
        ('the bakery sells the treats of known recipes', R['bakery']['h2'] == 'The bakery' and R['bakery']['items'] == ['jelly', 'pie'] and R['baked'] == {'spent': 20, 'pie': 1}),
        ('the workshop makes one tool a week', R['workshop']['made'] == 1 and R['workshop']['lantern'] >= 1 and 'next week' in R['workshop']['toast']),
        ('the bandstand fills Joy', R['band'] == 100),
        ('a new day and a new week come round', R['next day'] == {'rest': 30, 'made': 2}),
        ('an older save loads', R['older save'] == {'b': [], 'u': {}}),
        ('no script errors', not errs),
    ])

asyncio.run(main())
