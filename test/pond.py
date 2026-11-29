# The pond (spec section 4.4.26) in a phone-sized headless browser: walking up to the pond starts the frog family;
# spawn, then tadpoles, then frogs, one more every three days up to five, hopping between the pond and the beds; a
# Tide little diving once a day for what sank, with its label and what it finds; no dive without a Tide little or a
# second time in a day. Days are moved with a stand-in for localDay.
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
# stand by the pond: the floor tile beside it nearest the gate
NEAR = """() => { const M = GA.M, t = pondTiles(M); let best = null, bd = 1e9; for (const p of t) for (const [dx, dy] of DIRS) { const x = p.x + dx, y = p.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue; const ch = M.rows[y][x]; if (ch !== '.' && ch !== ',') continue; const d = Math.abs(x - M.start.x) + Math.abs(y - M.start.y); if (d < bd) { bd = d; best = { x, y, p }; } }
  GA.px = best.x; GA.py = best.y; GA.at = { x: best.x, y: best.y }; GA.path = []; GA.trail = GA.trail.map(() => ({ x: best.x, y: best.y })); GA.lits.forEach(f => { f.x = best.x; f.y = best.y; f.play = null; }); return best; }"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("""() => { closeSheet(); S.quests = 9; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.dust = 0;
          const r = RNG(5); S.littles = [newLittle('tide', r), newLittle('ember', r)]; S.party = S.littles.map(l => l.id);
          window.__day = localDay(); window.localDay = () => __day; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        rec('news', await ev("() => NEWS.some(n => n.v === 65 && n.title === 'The pond')"))
        # find a quarter-0 garden with a pond: the nest's seed decides, so try seeds until one has
        rec('pond', await ev("() => { for (let s = 1; s < 400; s++) { S.nestSeed = s; gardenMaps.clear(); if (pondTiles(gardenMap(0)).length) return { seed: s, n: pondTiles(gardenMap(0)).length }; } return null; }"))
        await ev("() => { delete ensureGarden().frogs; delete ensureGarden().dive; enterGarden(); GA.night = 0; }")
        await page.wait_for_timeout(400)
        rec('before', await ev("() => ensureGarden().frogs || null"))
        await ev(NEAR); await page.wait_for_timeout(500)
        rec('spawn', await ev("() => ({ frogs: S.garden.frogs, fam: frogFamily(), toast: __toasts.some(t => t.startsWith('There is frog spawn')) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'pond-1-spawn.png'))
        # the family over the days
        rec('days', await ev("() => { const f0 = S.garden.frogs.from, out = []; for (const d of [0, 1, 2, 3, 4, 6, 7, 10, 13, 16, 40]) { window.__day = f0 + d; const F = frogFamily(); out.push([d, F.st, F.n]); } window.__day = f0 + 10; return out; }"))
        await page.wait_for_timeout(600)
        rec('label', await ev("() => frogLabel(frogFamily())"))
        await page.screenshot(path=os.path.join(SHOTS, 'pond-2-frogs.png'))

        # a Tide little dives once a day
        near = await ev("() => ({ x: GA.at.x, y: GA.at.y })")
        await ev("() => { __toasts.length = 0; window.__labels = []; const l0 = villageLabel; window.villageLabel = (c, x, y, s) => { __labels.push(s); l0(c, x, y, s); }; }")
        rec('find', await ev("() => diveFind()"))
        before = await ev("() => ({ dust: S.dust, pantry: Object.assign({}, S.pantry), seeds: Object.assign({}, S.garden.seeds) })")
        await ev("() => { const t = pondTiles(GA.M).find(p => Math.abs(p.x - GA.at.x) + Math.abs(p.y - GA.at.y) === 1); dipPond(t.x, t.y); }")
        await page.wait_for_timeout(500)
        rec('diving', await ev("() => ({ dive: !!GA.dive, label: __labels.includes('Diving for treasure'), toast: __toasts.slice() })"))
        await page.screenshot(path=os.path.join(SHOTS, 'pond-3-dive.png'))
        await page.wait_for_function("!GA.dive", timeout=8000)
        rec('found', await ev("(b) => { const F = diveFind(); return { k: F.k, dust: S.dust - b.dust, berries: (S.pantry[F.el] || 0) - (b.pantry[F.el] || 0), seeds: (S.garden.seeds[F.el] || 0) - (b.seeds[F.el] || 0), day: S.garden.dive === localDay(), toast: __toasts.filter(t => t.includes('comes up with')), dives: S.j.dives }; }", before))
        # a second time today: no dive
        rec('again', await ev("() => { GA.lits.forEach(f => { f.play = null; }); __toasts.length = 0; const t = pondTiles(GA.M).find(p => Math.abs(p.x - GA.at.x) + Math.abs(p.y - GA.at.y) === 1); dipPond(t.x, t.y); return { dive: !!GA.dive, toast: __toasts.slice() }; }"))
        # tomorrow, without a Tide little in the party: no dive, a toe dipped in
        rec('no tide', await ev("() => { window.__day += 1; GA.lits = GA.lits.filter(f => !kindsOf(f.l).includes('tide')); __toasts.length = 0; const t = pondTiles(GA.M).find(p => Math.abs(p.x - GA.at.x) + Math.abs(p.y - GA.at.y) === 1); dipPond(t.x, t.y); return { dive: !!GA.dive, open: diveOpen(), toast: __toasts.slice() }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    d = {x[0]: (x[1], x[2]) for x in R['days']}
    F = R['found']
    finish([
        ('what\'s new tells of the pond', R['news']),
        ('a garden with a pond', R['pond'] is not None),
        ('no frog family before walking up to the pond', R['before'] is None),
        ('walking up to the pond, there is frog spawn', R['spawn']['frogs'] is not None and R['spawn']['fam']['st'] == 'spawn' and R['spawn']['toast']),
        ('spawn two days, tadpoles two, then a frog and one more every three days up to five', d[0] == ('spawn', 0) and d[1] == ('spawn', 0) and d[2] == ('tads', 0) and d[3] == ('tads', 0) and d[4] == ('frogs', 1) and d[6] == ('frogs', 1) and d[7] == ('frogs', 2) and d[10] == ('frogs', 3) and d[13] == ('frogs', 4) and d[16] == ('frogs', 5) and d[40] == ('frogs', 5)),
        ('the label counts the frog family', R['label'] == 'The frog family: 3'),
        ('a Tide little dives, with its label', R['diving']['dive'] and R['diving']['label'] and any('dives to the bottom' in t for t in R['diving']['toast'])),
        ('it comes up with what sank', len(F['toast']) == 1 and F['day'] and F['dives'] == 1 and ((F['k'] == 'dust' and F['dust'] in (8, 15)) or (F['k'] == 'berries' and F['berries'] == 2) or (F['k'] == 'seed' and F['seeds'] == 1))),
        ('once a day', not R['again']['dive'] and any('given up its treasure' in t for t in R['again']['toast'])),
        ('no dive without a Tide little', not R['no tide']['dive'] and R['no tide']['open'] and any('dips a toe in' in t for t in R['no tide']['toast'])),
        ('no script errors', not errs),
    ])

asyncio.run(main())
