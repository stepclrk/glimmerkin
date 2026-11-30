# Weather at the nest (spec section 4.3.5) in a phone-sized headless browser: the weather of each two hours by season,
# snow only in winter and a rainbow only by day after rain; rain with leaves over the littles, puddles and splashes;
# snow with a snow-little and its label; wind; the rainbow; and nothing changed in care. The weather is set with a
# stand-in for nestSkyNow.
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
SET = "k => { window.nestSkyNow = () => k; home.nsAt = 0; }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("() => { closeSheet(); S.quests = 12; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; const r = RNG(4); while (S.littles.length < 3) S.littles.push(newLittle(ELS[S.littles.length], r)); rebuildHome(); }")
        rec('news', await ev("() => NEWS.some(n => n.v === 63 && n.title === 'Weather at the nest')"))
        # the weather of each two hours, by season, over many days
        rec('odds', await ev("""() => { const out = {}; for (const sn of ['winter', 'spring', 'summer', 'autumn']) { const n = {}; for (let d = 0; d < 400; d++) for (let b = 0; b < 12; b++) { const k = nestSkyRoll(20000 + d, b, sn); n[k] = (n[k] || 0) + 1; } out[sn] = n; } return out; }"""))
        rec('now', await ev("() => Object.keys(NEST_SKY).includes(nestSkyNow())"))

        # rain: leaves over the littles, puddles, splashes
        await ev("() => { window.__labels = []; const l0 = villageLabel; window.villageLabel = (c, x, y, s) => { __labels.push(s); l0(c, x, y, s); }; }")
        care0 = await ev("() => [S.pet.belly, S.pet.joy, S.pet.rest].map(Math.round)")
        await ev(SET, 'rain'); await page.wait_for_timeout(2600)
        rec('rain', await ev("() => ({ k: home.nsk, leaves: home.nsLeaves, littles: home.lits.length, splashed: home.lits.some(f => f.nsSplash) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nestsky-1-rain.png'))
        # snow: a snow-little beside a little, with its label
        await ev(SET, 'snow'); await page.wait_for_timeout(700)
        rec('snow', await ev("() => ({ k: home.nsk, man: !!home.nsMan && !!home.nsSnowman, label: __labels.includes('A snow-little') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nestsky-2-snow.png'))
        await ev(SET, 'wind'); await page.wait_for_timeout(500)
        rec('wind', await ev("() => ({ k: home.nsk, man: !!home.nsMan })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nestsky-3-wind.png'))
        await ev(SET, 'rainbow'); await page.wait_for_timeout(500)
        rec('rainbow', await ev("() => home.nsk"))
        await page.screenshot(path=os.path.join(SHOTS, 'nestsky-4-rainbow.png'))
        await ev(SET, 'clear'); await page.wait_for_timeout(400)
        rec('clear', await ev("() => home.nsk"))
        rec('care', {'before': care0, 'after': await ev("() => [S.pet.belly, S.pet.joy, S.pet.rest].map(Math.round)")})
        await b.close()

    R = RESULTS
    rec('errors', errs)
    o = R['odds']
    finish([
        ('what\'s new tells of weather at the nest', R['news']),
        ('snow only in winter, and the season\'s weather most often in its season', 'snow' in o['winter'] and all('snow' not in o[s] for s in ['spring', 'summer', 'autumn']) and o['spring'].get('rain', 0) > o['summer'].get('rain', 0) and o['autumn'].get('wind', 0) > o['summer'].get('wind', 0) and o['summer'].get('clear', 0) > o['autumn'].get('clear', 0)),
        ('the weather now is one of the kinds', R['now']),
        ('in rain each little holds a leaf, and they splash', R['rain']['k'] == 'rain' and R['rain']['leaves'] == R['rain']['littles'] and R['rain']['splashed']),
        ('in snow a little builds a snow-little, with its label', R['snow']['k'] == 'snow' and R['snow']['man'] and R['snow']['label']),
        ('wind blows, and the snow-little is gone', R['wind']['k'] == 'wind' and not R['wind']['man']),
        ('a rainbow, then a clear sky', R['rainbow'] == 'rainbow' and R['clear'] == 'clear'),
        ('weather changes nothing in care', abs(R['care']['before'][0] - R['care']['after'][0]) <= 1 and abs(R['care']['before'][1] - R['care']['after'][1]) <= 1),
        ('no script errors', not errs),
    ])

asyncio.run(main())
