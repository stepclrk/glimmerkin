# Put things where you like (spec section 4.3.6) in a phone-sized headless browser: press and hold a keepsake, a lantern
# or a wind chime, move it, and it stays where it is let go, kept in the save and back after a reload; a keepsake keeps
# to the back rim and a chime to the front; a quick tap on a keepsake still tells its story; things never moved stay in
# their old places; an older save loads.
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
        rec('old save', await ev("() => { delete S.place; afterLoad(); return S.place; }"))
        await ev("""() => { closeSheet(); S.quests = 12; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.littles = []; S.party = []; S.eggs = [];
          S.keeps = [{ b: 'mossroot', i: 0, by: 'Pip', at: localDay() }, { b: 'tidehollow', i: 1, by: 'Pip', at: localDay() }];
          S.decor = ['decor:lantern:mossroot', 'decor:chime:tidehollow']; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; rebuildHome(); save(); }""")
        await page.wait_for_timeout(600)
        rec('news', await ev("() => NEWS.some(n => n.v === 64 && n.title === 'Put things where you like')"))
        box = await (await page.query_selector('#stage')).bounding_box()
        async def drag(get, to, hold=700):
            p0 = await ev(get)
            await page.mouse.move(box['x'] + p0['x'], box['y'] + p0['y']); await page.mouse.down(); await page.wait_for_timeout(hold)
            moving = await ev("() => home.moving && home.moving.k")
            t = await ev(to)
            for i in range(1, 9):
                await page.mouse.move(box['x'] + p0['x'] + (t['x'] - p0['x']) * i / 8, box['y'] + p0['y'] + (t['y'] - p0['y']) * i / 8); await page.wait_for_timeout(30)
            await page.screenshot(path=os.path.join(SHOTS, 'place-moving.png'))
            await page.mouse.up(); await page.wait_for_timeout(200)
            return moving

        # a quick tap on a keepsake still tells its story
        k0 = await ev("() => home.keepPos[0]")
        await page.mouse.click(box['x'] + k0['x'], box['y'] + k0['y']); await page.wait_for_timeout(400)
        rec('tap', await ev("() => ({ open: __toasts.some(t => t.includes('found by Pip')), moved: S.keeps[0].a })")); await page.wait_for_timeout(300)

        # the keepsake: along the back rim, to the far right; pulled to the front it stays on the back rim
        rec('keep held', await drag("() => home.keepPos[0]", "() => ({ x: home.cx + home.nestGeo.nrx * 0.9, y: home.nestGeo.ny - home.nestGeo.nry * 0.3 })"))
        rec('keep', await ev("() => ({ a: S.keeps[0].a, other: S.keeps[1].a, toast: __toasts.some(t => t.startsWith('The keepsake stays')) })"))
        rec('keep front', await ev("() => { home.moving = { k: 'keep', i: 1 }; moveThing({ x: home.cx, y: home.nestGeo.ny + home.nestGeo.nry }); const a = S.keeps[1].a; endMove(); return a; }"))

        # the lantern: round the isle, to the left
        rec('lant held', await drag("() => home.lantPos[0]", "() => ({ x: home.cx - home.rx * 0.95, y: home.gy })"))
        rec('lant', await ev("() => S.place.lant.mossroot"))
        # the chime: along the front rim, pushed past the end it stops at the end
        rec('chime held', await drag("() => home.chimePos[BIOMES.findIndex(b => b.id === 'tidehollow')]", "() => ({ x: home.cx + home.rx * 1.5, y: home.chimePos[BIOMES.findIndex(b => b.id === 'tidehollow')].y })"))
        rec('chime', await ev("() => S.place.chime.tidehollow"))
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(SHOTS, 'place-after.png'))
        # kept after a reload
        await ev("() => save()"); await page.reload(); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        await page.wait_for_timeout(500)
        rec('reload', await ev("() => ({ a: S.keeps[0].a, lant: S.place && S.place.lant.mossroot, chime: S.place && S.place.chime.tidehollow, unmoved: lantAng(1) === LANT_ANG[1] && chimeDx(0) === CHIME_DX[0] })"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('an older save loads with nothing moved', R['old save'] is None),
        ('what\'s new tells of it', R['news']),
        ('a quick tap on a keepsake tells its story and moves nothing', R['tap']['open'] and R['tap']['moved'] is None),
        ('a held keepsake moves along the back rim and stays', R['keep held'] == 'keep' and 1.85 < R['keep']['a'] <= 1.94 and R['keep']['other'] is None and R['keep']['toast']),
        ('a keepsake keeps to the back rim', 1.06 <= R['keep front'] <= 1.94),
        ('a held lantern moves round the isle and stays', R['lant held'] == 'lant' and 170 <= R['lant'] <= 190),
        ('a held chime moves along the front rim, no further than its end', R['chime held'] == 'chime' and R['chime'] == 0.9),
        ('all kept after a reload, and things never moved stay in their places', R['reload']['a'] == R['keep']['a'] and R['reload']['lant'] == R['lant'] and R['reload']['chime'] == 0.9 and R['reload']['unmoved']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
