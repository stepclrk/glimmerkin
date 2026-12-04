# The Saturday fair (spec section 4.4.24) in a phone-sized headless browser: no fair on a weekday; on Saturday the
# bunting, the tent and the Fair button; the contests in turn by weekend; the best-dressed Glimmerkin, where what is
# worn decides the place; one entry a weekend, kept into Sunday and gone the next weekend; the little-games contest
# played from the village; rosettes and stardust; an older save. The day of the week comes from a stand-in for fairDow.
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
# a weekend whose contest is the one asked for: fairKey and localDay moved together, keeping the day of the week
WEEK = "([dow, id]) => { window.fairDow = () => dow; const base = 7 * 3000 + 5; let k = base; while (FAIR_CONTESTS[Math.floor(k / 7) % FAIR_CONTESTS.length] !== id) k += 7; const day = k + (dow + 1) % 7; window.localDay = () => day; return fairKey(); }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        rec('old save', await ev("() => { delete S.fair; afterLoad(); return S.fair; }"))
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 2; S.elders = [mk('Ember', 111, 'ember')]; afterLoad(); S.dust = 0; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }", ELDER)
        rec('news', await ev("() => NEWS.some(n => n.v === 61 && n.title === 'The Saturday fair')"))

        # a Wednesday: no fair
        await ev(WEEK, [3, 'dressed'])
        await ev("() => enterVillage()"); await page.wait_for_timeout(300)
        rec('weekday', await ev("() => ({ on: fairOn(), button: ui.barVillage.querySelector('[data-v=fair]').hidden, tent: VL.spots.some(s => s.kind === 'fair') })"))
        await ev("() => leaveVillage()")

        # Saturday, the best-dressed Glimmerkin: bunting, the tent, the button, and a toast on walking in
        k = await ev(WEEK, [6, 'dressed'])
        await ev("() => { __toasts.length = 0; S.pet.wear = { neck: 'scarf' }; enterVillage(); }"); await page.wait_for_timeout(400)
        rec('saturday', await ev("() => ({ on: fairOn(), contest: fairContest(), button: !ui.barVillage.querySelector('[data-v=fair]').hidden, tent: VL.spots.some(s => s.kind === 'fair'), toast: __toasts.some(t => t.startsWith('It is the Saturday fair')) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'fair-1-village.png'))
        await page.click('#bar-village [data-v="fair"]')
        rec('sheet', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, text: ui.sheet.textContent.includes('best-dressed'), go: !!ui.sheet.querySelector('[data-do=go]'), rivals: fairRivals().length })"))
        await page.screenshot(path=os.path.join(SHOTS, 'fair-2-sheet.png'))
        # what is worn decides the place: a scarf alone against the same rivals as a full look in season
        rec('scores', await ev("() => { const a = dressScore({ wear: { neck: 'scarf' } }), sn = seasonNow(), hat = WEAR_IDS.find(id => WEAR[id].season === sn && WEAR[id].slot === 'head'); const full = dressScore({ wear: { head: hat, neck: 'scarf', face: 'specs' } }); return { a, full, none: dressScore({}) }; }"))
        rec('enter', await ev("(c) => { const d = S.dust; eval(c)('[data-do=go]'); return { place: S.fair.place, dust: S.dust - d, ros: Object.assign({}, S.fair.ros), h2: ui.sheet.querySelector('h2').textContent, card: ui.sheet.textContent }; }", CLICK))
        await page.screenshot(path=os.path.join(SHOTS, 'fair-3-rosette.png'))
        expect = await ev("() => 1 + fairRivals().filter(r => r.score > dressScore({ wear: { neck: 'scarf' } })).length")
        rec('expect', expect)
        # one entry a weekend: the sheet shows the result, and a second entry changes nothing
        rec('again', await ev("() => { closeSheet(); const d = S.dust, p = fairEnter(1); openFair(); return { same: p === S.fair.place, dust: S.dust - d, shows: ui.sheet.textContent.includes('You came') }; }"))
        # Sunday, the same weekend: still entered
        rec('sunday', await ev("(k) => { closeSheet(); window.fairDow = () => 0; window.localDay = () => k + 1; return { key: fairKey() === k, place: ensureFair().place, on: fairOn() }; }", k))
        await ev("() => { closeSheet(); leaveVillage(); }")

        # the next weekend: the little-games contest, played from the village
        await ev(WEEK, [6, 'games'])
        await ev("() => { S.littles = S.littles.length ? S.littles : []; if (!S.littles.some(l => gameOf(l))) { const r = RNG(9); S.littles.push(newLittle('bloom', r)); } enterVillage(); }"); await page.wait_for_timeout(300)
        await page.click('#bar-village [data-v="fair"]')
        rec('games sheet', await ev("() => ({ fresh: S.fair.place === 0, contest: fairContest(), plays: ui.sheet.querySelectorAll('[data-do=play]').length })"))
        await ev(CLICK, '[data-do=play]')
        await page.wait_for_timeout(400)
        rec('playing', await ev("() => ({ scene, fair: BW && BW.fair === fairKey(), game: BW && BW.gid })"))
        await ev("() => { BW.played = true; if (BW.gid === 'swap') BW.basket = BW.goal; }")
        rec('games result', await ev("() => { const d = S.dust; gameOver(BW, false); return { place: S.fair.place, dust: S.dust - d, text: ui.sheet.textContent }; }"))
        await page.screenshot(path=os.path.join(SHOTS, 'fair-4-games.png'))
        rec('ros', await ev("() => Object.values(S.fair.ros).reduce((a, b) => a + b, 0)"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('an older save loads with no fair', R['old save'] is None),
        ('what\'s new tells of the fair', R['news']),
        ('no fair on a weekday: no tent and no button', not R['weekday']['on'] and R['weekday']['button'] and not R['weekday']['tent']),
        ('on Saturday the tent and the Fair button, and a toast walking in', R['saturday']['on'] and R['saturday']['contest'] == 'dressed' and R['saturday']['button'] and R['saturday']['tent'] and R['saturday']['toast']),
        ('the fair sheet names the contest and three other entries', R['sheet']['h2'] == 'The Saturday fair' and R['sheet']['text'] and R['sheet']['go'] and R['sheet']['rivals'] == 3),
        ('what is worn counts, more for a full look in season', R['scores']['none'] == 0 and R['scores']['a'] < R['scores']['full'] and R['scores']['full'] == 1),
        ('entering gives the place against the villagers, a rosette and its stardust', R['enter']['place'] == R['expect'] and R['enter']['dust'] == {1: 30, 2: 20, 3: 15, 4: 10}[R['expect']] and sum(R['enter']['ros'].values()) == 1 and 'rosette' in R['enter']['card']),
        ('one entry a weekend', R['again']['same'] and R['again']['dust'] == 0 and R['again']['shows']),
        ('the entry holds into Sunday', R['sunday']['key'] and R['sunday']['place'] == R['enter']['place'] and R['sunday']['on']),
        ('the next weekend is the little-games contest, open to enter', R['games sheet']['fresh'] and R['games sheet']['contest'] == 'games' and R['games sheet']['plays'] >= 1),
        ('a little plays its game for the fair', R['playing']['scene'] == 'bonus' and R['playing']['fair']),
        ('the game\'s end enters it, with a rosette and stardust', R['games result']['place'] >= 1 and R['games result']['dust'] >= 10 and 'For the fair' in R['games result']['text']),
        ('rosettes are kept', R['ros'] == 2),
        ('no script errors', not errs),
    ])

asyncio.run(main())
