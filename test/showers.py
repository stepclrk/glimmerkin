# Rain showers in the garden (spec section 4.4.23) in a phone-sized headless browser: the first shower waits an hour
# after the garden hears of showers; one shower in every three hours, spaced apart; a shower waters a bed waiting to be
# tended, keeping its glimmer, unless a little of its kind came first; while away too; rain on screen with the littles
# dancing; the rainbow after it ending over a hidden place not found yet, on screen and on the map; no ending once every
# hidden place is found. The clock is moved with a stand-in for Date.now.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 5521; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const D0 = Date.now; window.__shift = 0; Date.now = () => D0() + window.__shift; })()"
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
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("""() => { closeSheet(); S.quests = 9; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          const r = RNG(5); S.littles = [newLittle('ember', r), newLittle('gale', r)]; S.party = [S.littles[0].id, S.littles[1].id];
          window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")

        # an older garden has no rainFrom: the first shower can fall only an hour from now
        rec('first', await ev("() => { delete ensureGarden().rainFrom; enterGarden(); const now = Date.now(), f = rainFrom(); return { wait: (f - now) / 60000, sky: showerNow(), next: nextShower(now) >= f }; }"))
        rec('news', await ev("() => NEWS.some(n => n.v === 60 && n.title === 'Rain showers')"))

        # one shower in every three hours, each well apart from the next
        rec('schedule', await ev("""() => { const n0 = showerSlot(Date.now()); let ok = true, gaps = []; for (let n = n0; n < n0 + 400; n++) { const a = showerStart(n), b = showerStart(n + 1); if (showerSlot(a) !== n) ok = false; gaps.push(b - a); }
          return { inSlot: ok, min: Math.min(...gaps) / 60000, max: Math.max(...gaps) / 3600000 }; }"""))

        # watering: a past shower tends a bed waiting since before it, as a little would; a little that came first wins
        rec('water', await ev("""() => { const g = ensureGarden(); g.rainFrom = 0; const now = Date.now(), n = showerSlot(now) - 1, s = showerStart(n), Z = here();
          Z.beds = {}; Z.beds[0] = { el: 'tide', st: 0, t: 0, w: s - 1000, gl: true };      // no Tide little: only the rain can water it
          Z.beds[1] = { el: 'ember', st: 0, t: 0, w: s - 2 * 3600000, gl: true };           // Ember little came an hour before the rain
          Z.beds[2] = { el: 'tide', st: 0, t: 0, w: now - 1000, gl: true };                 // waiting since after the last shower
          const was = growBeds(now); return { s, rained: was.rained.length, helped: was.helped.length, b0: [Z.beds[0].t === s || Z.beds[0].st > 0, Z.beds[0].gl], b1: Z.beds[1].t === Z.beds[1].w - (Z.beds[1].st ? 0 : 0) || Z.beds[1].st > 0, b1rain: Z.beds[1].t === s, b2: Z.beds[2].t }; }"""))

        # away: a shower while away is told on coming back
        await ev("() => leaveGarden()")
        rec('away', await ev("""() => { __toasts.length = 0; const now = Date.now(), s = showerStart(showerSlot(now) - 1), Z = here();
          Z.beds = {}; Z.beds[0] = { el: 'tide', st: 0, t: 0, w: s - 1000, gl: true }; Z.beds[1] = { el: 'tide', st: 0, t: 0, w: s - 2000, gl: true };
          enterGarden(); return __toasts.slice(); }"""))

        # rain: move the clock into the next shower
        # (first to a clear minute before it: if the real clock is already in a shower, the sky would go from rain to rain)
        await ev("() => { GA.night = 0; const now = Date.now(); let n = showerSlot(now); if (showerStart(n) < now) n++; window.__n = n; window.__shift += showerStart(n) - 60000 - now; }")
        await page.wait_for_function("GA && GA.sky === null", timeout=10000)
        await ev("() => { __toasts.length = 0; window.__shift += 120000; }")
        await page.wait_for_function("GA && GA.sky === 'rain'", timeout=10000)
        hops = 0
        for _ in range(12):
            hops += await ev("() => GA.lits.filter(f => f.hop > 0).length"); await page.wait_for_timeout(150)
        rec('rain', await ev("() => ({ sky: GA.sky, now: showerNow().st, toast: __toasts.filter(t => t.startsWith('A rain shower') || t.startsWith('It is raining')) })"))
        rec('dance', hops)
        await page.screenshot(path=os.path.join(SHOTS, 'showers-1-rain.png'))

        # the rainbow after it: its foot on a hidden place not found yet, with a label and a star on the map
        await ev("() => { __toasts.length = 0; window.__labels = []; const l0 = villageLabel; window.villageLabel = (c, x, y, s) => { __labels.push(s); l0(c, x, y, s); }; window.__shift += SHOWER_LEN; }")
        await page.wait_for_function("GA && GA.sky === 'bow'", timeout=10000)
        await ev("() => { window.__shift += 25000; }")
        await page.wait_for_timeout(500)
        bow = rec('bow', await ev("() => { const w = showerNow(), i = rainbowHide(w.n); return { st: w.st, n: w.n === __n, hide: i, unfound: i >= 0 && !here().open[i], toast: __toasts.slice(), label: __labels.includes('The rainbow ends here') }; }"))
        # bring the place where the rainbow ends on screen
        await ev("i => { const h = GA.M.hides[i]; GA.px = h.at.x; GA.py = h.at.y; GA.at = { x: h.at.x, y: h.at.y }; GA.trail = GA.trail.map(() => ({ x: h.at.x, y: h.at.y })); GA.lits.forEach(f => { f.x = h.at.x; f.y = h.at.y; }); }", bow['hide'])
        await page.wait_for_timeout(600)
        await page.screenshot(path=os.path.join(SHOTS, 'showers-2-rainbow.png'))
        rec('map', await ev("() => { openGardenMap(); const t = ui.sheet.textContent; closeSheet(); return t.includes('The star shows where the rainbow ends.'); }"))

        # every hidden place found: a rainbow, but no ending to point at
        rec('all found', await ev("() => { GA.M.hides.forEach((h, i) => { here().open[i] = 1; }); __labels.length = 0; return rainbowHide(showerNow().n); }"))
        await page.wait_for_timeout(400)
        rec('no label', await ev("() => !__labels.includes('The rainbow ends here')"))
        # after the rainbow, a clear sky
        await ev("() => { window.__shift += RAINBOW_LEN; }")
        await page.wait_for_function("GA && GA.sky === null", timeout=10000)
        rec('clear', await ev("() => showerNow()"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('the first shower waits an hour after the garden hears of showers', 59 < R['first']['wait'] <= 60.1 and R['first']['sky'] is None and R['first']['next']),
        ('what\'s new tells of rain showers', R['news']),
        ('one shower in every three hours, never closer than the shower and its rainbow', R['schedule']['inSlot'] and R['schedule']['min'] > 21 and R['schedule']['max'] < 6),
        ('a shower waters a bed waiting since before it, and it can still glimmer', R['water']['b0'] == [True, True] and R['water']['rained'] >= 1),
        ('a little that would come before the rain tends first', R['water']['helped'] == 1 and not R['water']['b1rain']),
        ('a bed waiting since after the last shower is not watered', R['water']['b2'] == 0),
        ('coming back, a shower while away is told', any(t.startswith('A rain shower watered 2 flowers') for t in R['away'])),
        ('rain falls with a toast', R['rain']['sky'] == 'rain' and R['rain']['now'] == 'rain' and len(R['rain']['toast']) == 1),
        ('the littles dance in the rain', R['dance'] > 0),
        ('a rainbow follows, ending over a hidden place not found yet, with its label', R['bow']['st'] == 'bow' and R['bow']['n'] and R['bow']['unfound'] and R['bow']['label'] and any('rainbow' in t for t in R['bow']['toast'])),
        ('the garden map shows where the rainbow ends', R['map']),
        ('once every hidden place is found, the rainbow ends over none', R['all found'] == -1 and R['no label']),
        ('then the sky clears', R['clear'] is None),
        ('no script errors', not errs),
    ])

asyncio.run(main())
