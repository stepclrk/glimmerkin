# Weather (spec section 4.4.21) in a phone-sized headless browser: none before the fourteenth quest, then the unlock
# sheet; the weather named beside the world's rule and told in its sheet; rain filling the dry hollow into a path that
# can be walked; fog closing in around the Glimmerkin; and wind pushing it a step, only onto a quiet tile.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4421; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
FIND = """id => { for (let s = 1; s < 6000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'realm', name: 'Weathered Vale' };
  const w = questWorld(P, partyLittles()); if (w.weather === id && (id !== 'rain' || w.hollow) && !w.rollers && !w.cells.some(c => c.enemy && c.enemy.walk) && w.rule !== 'gloamglass' && w.rule !== 'tidehollow') return P; } return null; }"""
START = """P => { closeSheet(); S.pet.rest = 100; startQuest(P); Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; __toasts.length = 0; }"""
TAP = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); }"
LEAVE = "() => { closeSheet(); Q = null; scene = 'home'; setSceneUI(); }"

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
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'weather'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        await ev("() => { S.quests = 20; }")
        P = {id: await ev(FIND, id) for id in ['rain', 'fog', 'wind']}
        rec('found', {k: bool(v) for k, v in P.items()})
        rec('before', await ev("P => { S.quests = 13; return { open: weatherOpen(), any: !!questWorld(P, partyLittles()).weather }; }", P['rain']))
        rec('unlock', await ev("() => { S.quests = 14; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))
        await ev("() => { S.quests = 20; }")

        # rain: named beside the rule, told in its sheet, and the hollow fills into a path
        await ev(START, P['rain'])
        rec('chip', await ev("() => document.querySelector('#q-rule').textContent"))
        rec('sheet', await ev("() => { openRule(); const t = ui.sheet.textContent; closeSheet(); return t.includes('Rain for this visit'); }"))
        hk = await ev("() => Q.world.hollow.y * Q.world.W + Q.world.hollow.x")
        rec('dry', await ev("k => ({ t: Q.world.cells[k].t })", hk))
        await page.wait_for_function("k => Q.world.cells[k].puddle", arg=hk, timeout=15000)
        rec('filled', await ev("k => ({ t: Q.world.cells[k].t, toast: __toasts.filter(t => t.startsWith('The rain has filled')).length, told: __toasts.filter(t => t.startsWith('Rain for this visit')).length })", hk))
        # walk across it
        ends = await ev("""k => { const w = Q.world, x = k % w.W, y = (k - x) / w.W, [dx, dy] = x % 2 ? [1, 0] : [0, 1]; const a = (y - dy) * w.W + x - dx, b = (y + dy) * w.W + x + dx; [a, b].forEach(j => { w.cells[j].item = null; }); return [a, b]; }""", hk)
        await ev("a => { const w = Q.world, x = a % w.W, y = (a - x) / w.W; Q.px = x; Q.py = y; Q.fx = x; Q.fy = y; }", ends[0])
        await page.wait_for_timeout(300)
        await ev(TAP, ends[1])
        await page.wait_for_function("b => Q.py * Q.world.W + Q.px === b && !Q.walking", arg=ends[1], timeout=8000)
        rec('crossed', await ev("() => Q.trail.slice(0, 3)"))
        await page.screenshot(path=os.path.join(SHOTS, 'weather-rain.png'))
        await ev(LEAVE)

        # fog: the edges of the play area are hidden in light grey, the Glimmerkin's tile is clear
        await ev(START, P['fog'])
        await page.wait_for_timeout(600)
        rec('fog', await ev("""() => { const c = document.querySelector('canvas'), x = c.getContext('2d'), d = (px, py) => { const p = x.getImageData(px * DPR, py * DPR, 1, 1).data; return (p[0] + p[1] + p[2]) / 3; };
          const far = Q.px < Q.world.W / 2 ? Q.world.W - 0.5 : 0.5, fy = Q.py < Q.world.H / 2 ? Q.world.H - 0.5 : 0.5; return { far: d(Q.ox + far * Q.ts, Q.oy + fy * Q.ts), chip: document.querySelector('#q-rule').textContent }; }"""))
        await page.screenshot(path=os.path.join(SHOTS, 'weather-fog.png'))
        await ev(LEAVE)

        # wind: a gust pushes the Glimmerkin one step the wind's way, onto a quiet tile
        await ev(START, P['wind'])
        await ev("""() => { const w = Q.world, [dx, dy] = WDIRS[w.windDir]; w.cells.forEach(c => { if (c.item && !c.item.keep && c.item.k !== 'shard') c.item = null; }); for (let k = 0; k < w.cells.length; k++) { const x = k % w.W, y = (k - x) / w.W, n = (y + dy) * w.W + x + dx; if (x + dx < 0 || y + dy < 0 || x + dx >= w.W || y + dy >= w.H) continue; if (moverBare(w, k) && moverBare(w, n)) { Q.px = x; Q.py = y; Q.fx = x; Q.fy = y; Q.wx.gust = 0.3; window.__from = k; window.__to = n; return; } } }""")
        await page.wait_for_function("() => Q.wx.gusts >= 1", timeout=10000)
        await page.wait_for_timeout(500)
        rec('gust', await ev("() => ({ at: Q.py * Q.world.W + Q.px, to: __to, toast: __toasts.filter(t => t.startsWith('A gust pushes')).length, chip: document.querySelector('#q-rule').textContent })"))
        rec('older save', await ev("() => { delete S.j.weatherTold; afterLoad(); return JSON.stringify(S.j.weatherTold); }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('a world of each weather is found', all(R['found'].values())),
        ('no weather before the fourteenth quest', R['before'] == {'open': False, 'any': False}),
        ('the unlock sheet tells of weather', 'Weather' in R['unlock']),
        ('the weather is named beside the rule', R['chip'].endswith('Rain')),
        ('the rule sheet tells of the weather', R['sheet']),
        ('rain fills the dry hollow into a path, and says so', R['dry'] == {'t': 'wall'} and R['filled']['t'] == 'floor' and R['filled']['toast'] == 1 and R['filled']['told'] == 1),
        ('the filled hollow can be walked across', len(R['crossed']) == 3),
        ('fog hides the far side in light grey', R['fog']['far'] > 150 and R['fog']['chip'].endswith('Fog')),
        ('wind pushes the Glimmerkin a step, onto a quiet tile', R['gust']['at'] == R['gust']['to'] and R['gust']['toast'] == 1 and R['gust']['chip'].endswith('Wind')),
        ('an older save loads', R['older save'] == '{}'),
        ('no script errors', not errs),
    ])

asyncio.run(main())
