# Evenings at the fire (spec section 4.4.27) in a phone-sized headless browser: in the afternoon a tap on open ground
# does nothing; in the evening the toast and hint say so, each tap is a beat with a ring and notes from the singers;
# eight steady taps make a proper song that lifts Joy by 10 once an evening; an unsteady beat or too few taps only
# sing along; the steadiness rule. The hour comes from a stand-in for eveHour.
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
# open ground: a point well away from every spot in the village
OPEN = "() => { for (let y = VH - botIn - 30; y > topIn + 200; y -= 12) for (let x = 30; x < VW - 30; x += 12) if (VL.spots.every(s => Math.hypot(x - s.x, y - s.y) > s.r + 30)) return { x, y }; return null; }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 3; S.elders = [mk('Ember', 111, 'ember'), mk('Moss', 222, 'bloom')]; afterLoad(); S.pet.joy = 40; window.fairDow = () => 3; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }", ELDER)
        rec('news', await ev("() => NEWS.some(n => n.v === 66 && n.title === 'Evenings at the fire')"))
        rec('steady', await ev("() => ({ even: eveSteady([0, .4, .8, 1.2, 1.6]), wobble: eveSteady([0, .4, .8, 1.0, 1.9]), few: eveSteady([0, .4]), slow: eveSteady([0, 2, 4, 6]) })"))

        # the afternoon: a tap on open ground is nothing
        await ev("() => { window.eveHour = () => 15; enterVillage(); }"); await page.wait_for_timeout(300)
        pt = await ev(OPEN)
        rec('afternoon', await ev("p => ({ took: eveningTap(p), eve: !!VL.eve, hint: document.querySelector('#q-hint').textContent.includes('evening') })", pt))
        await ev("() => leaveVillage()")

        # the evening: the toast and the hint
        await ev("() => { __toasts.length = 0; window.eveHour = () => 19; enterVillage(); }"); await page.wait_for_timeout(300)
        rec('evening', await ev("() => ({ toast: __toasts.some(t => t.startsWith('It is evening')), hint: document.querySelector('#q-hint').textContent.startsWith('It is evening') })"))
        pt = await ev(OPEN)
        # three unsteady taps: they sing along, no proper song
        for gap in [300, 700, 250]:
            await ev("p => villageTap(p)", pt); await page.wait_for_timeout(gap)
        await page.wait_for_function("VL.eve && !VL.eve.taps.length", timeout=6000)
        rec('along', await ev("() => ({ joy: Math.round(S.pet.joy), toast: __toasts.some(t => t.startsWith('The village sings along')), sang: S.village.sang })"))
        # a real tap on the stage is a beat, with its ring
        box = await (await page.query_selector('#stage')).bounding_box()
        await page.mouse.click(box['x'] + pt['x'], box['y'] + pt['y']); await page.wait_for_timeout(100)
        rec('rings', await ev("() => ({ rings: VL.eve.rings.length, taps: VL.eve.taps.length })"))
        await page.screenshot(path=os.path.join(SHOTS, 'evening-1-song.png'))
        await page.wait_for_function("VL.eve && !VL.eve.taps.length", timeout=6000)
        # eight steady taps, timed in the page so a busy machine cannot unsteady them
        await ev("p => new Promise(res => { let i = 0; const go = () => { villageTap(p); if (++i < 8) setTimeout(go, 380); else res(); }; go(); })", pt)
        await page.wait_for_function("VL.eve && !VL.eve.taps.length", timeout=6000)
        rec('song', await ev("() => ({ joy: Math.round(S.pet.joy), sang: S.village.sang === localDay(), songs: S.j.songs, toast: __toasts.some(t => t.startsWith('The whole village sings with you')) })"))
        # again the same evening: a song, but no more Joy
        await ev("p => new Promise(res => { let i = 0; const go = () => { villageTap(p); if (++i < 8) setTimeout(go, 380); else res(); }; go(); })", pt)
        await page.wait_for_function("VL.eve && !VL.eve.taps.length", timeout=6000)
        rec('again', await ev("() => ({ joy: Math.round(S.pet.joy), toast: __toasts.some(t => t.startsWith('Another song round the fire')) })"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('what\'s new tells of evenings at the fire', R['news']),
        ('a steady beat is told from an unsteady one, too few taps or too slow', R['steady'] == {'even': True, 'wobble': False, 'few': False, 'slow': False}),
        ('in the afternoon, a tap on open ground is nothing', not R['afternoon']['took'] and not R['afternoon']['eve'] and not R['afternoon']['hint']),
        ('in the evening, the toast and the hint say so', R['evening']['toast'] and R['evening']['hint']),
        ('a few unsteady taps only sing along', R['along']['joy'] == 40 and R['along']['toast'] and R['along']['sang'] is None),
        ('a tap on the stage is a beat, with a ring', R['rings'] == {'rings': 1, 'taps': 1}),
        ('eight steady taps make a proper song, and Joy goes up by 10', R['song']['joy'] == 50 and R['song']['sang'] and R['song']['songs'] == 1 and R['song']['toast']),
        ('only once an evening', R['again']['joy'] == 50 and R['again']['toast']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
