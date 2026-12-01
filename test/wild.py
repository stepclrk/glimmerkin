# Wild worlds (spec section 4.4.18) in a phone-sized headless browser: offered as one of the three portals from the
# journey's third region, never before; nine by thirteen, with the view following the Glimmerkin across and down; a map
# in the top panel, never over the tiles; taps landing on the right tile wherever the view is; the rest spot giving
# each little that is low a spark back, once; and a wild world finished through its portal. Smaller worlds do not scroll.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 7311; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
OPEN_UP = "() => { const w = Q.world; w.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; }"
TAP = "([x, y]) => questTap({x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts})"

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
        await ev("""() => { window.__fast = true; closeSheet(); S.quests = 20; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); ensureJourney && ensureJourney(); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")

        # the portals: no wild world in the journey's first two regions; one from the third, never the region's own
        rec('before', await ev("() => { const out = []; for (let i = 0; i < 2; i++) { S.reg.i = i; rollPortals(true); out.push(S.portals.list.filter(o => o.size === 'wild').length); } return out; }"))
        rec('third region', await ev("() => { const out = []; for (let n = 0; n < 6; n++) { S.reg.i = 2 + (n % 3); rollPortals(true); const rb = regionBiome(S.reg.i).id, wl = S.portals.list.filter(o => o.size === 'wild'); out.push({ n: wl.length, notRegion: wl.every(o => o.biome !== rb) }); } return out; }"))
        rec('card', await ev("() => { S.reg.i = 2; rollPortals(true); openQuestSheet(); const t = ui.sheet.textContent; closeSheet(); return t.includes('Wild world'); }"))

        # a smaller world does not scroll
        await ev("() => { closeSheet(); S.pet.rest = 100; startQuest({seed: 515, biome: 'tidehollow', size: 'realm', name: 'Small'}); }")
        rec('realm', await ev("() => ({ scroll: !!Q.scroll, W: Q.world.W })"))
        await ev("() => { Q = null; scene = 'home'; }")

        # a wild world: nine by thirteen, the view on the Glimmerkin, the map in the corner
        await ev("() => { closeSheet(); S.pet.rest = 100; startQuest({seed: 4242, biome: 'cloudspire', size: 'wild', name: 'Windward'}); }")
        await page.wait_for_timeout(400)
        w0 = rec('wild', await ev("() => { const s = Q.scroll, w = Q.world, [px, py] = [Q.ox + (Q.px + 0.5) * Q.ts, Q.oy + (Q.py + 0.5) * Q.ts]; return { W: w.W, H: w.H, scroll: !!s, spanX: s.spanX, spanY: s.spanY, onScreen: px > s.left && px < s.left + s.vw && py > s.top && py < s.top + s.ah, rest: !!w.rest, label: document.querySelector('#q-biome').textContent }; }"))
        await page.screenshot(path=os.path.join(SHOTS, 'wild-1.png'))
        # the map sits in the top panel, under the sound button: clear of every tile and of the button, so no tap on the
        # world can land on it, at every phone size
        rec('map place', await ev("""() => { const m = $('#q-map').getBoundingClientRect(), snd = $('#btn-sound').getBoundingClientRect(), hud = ui.hud.getBoundingClientRect(), s = Q.scroll;
          return { shown: !$('#q-map').hidden && m.width > 40 && m.height > 60, inPanel: m.top >= hud.top && m.bottom <= hud.bottom && m.right <= hud.right, aboveTiles: m.bottom <= s.top - 6, clearOfSound: m.top >= snd.bottom + 2, top: topIn, hudBottom: hud.bottom }; }"""))
        sizes = {}
        for vw, vh in ((360, 640), (414, 896), (320, 568)):
            await page.set_viewport_size({'width': vw, 'height': vh}); await page.wait_for_timeout(250)
            sizes[f'{vw}x{vh}'] = await ev("() => { const m = $('#q-map').getBoundingClientRect(), snd = $('#btn-sound').getBoundingClientRect(); return m.bottom <= Q.scroll.top - 6 && m.top >= snd.bottom + 2 && Q.scroll.ah > 4 * Q.ts; }")
        rec('map sizes', sizes)
        await page.set_viewport_size({'width': 390, 'height': 760}); await page.wait_for_timeout(250)
        # the top-right tile on screen, where the map used to sit, takes a tap like any other
        rec('corner tap', await ev("""() => { const w = Q.world, s = Q.scroll, x = Math.floor((s.left + s.vw - 20 - Q.ox) / Q.ts), y = Math.floor((s.top + 20 - Q.oy) / Q.ts);
          Q.sel = null; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); const r = !!Q.sel && Q.sel.x === x && Q.sel.y === y; Q.sel = null; return r; }"""))
        await ev(OPEN_UP)
        # walk to the far corner of the world, a step at a time on screen, so the view has to follow
        far = await ev("() => { const w = Q.world, r = flood(w, Q.px, Q.py, Q); let best = null, bd = -1; for (const k of r.keys()) { const x = k % w.W, y = (k - x) / w.W, d = Math.abs(x - Q.px) + Math.abs(y - Q.py); if (d > bd && w.cells[k].t === 'floor' && !w.cells[k].item && !w.cells[k].rest) { bd = d; best = [x, y]; } } return best; }")
        cam0 = await ev("() => [Q.scroll.cx, Q.scroll.cy]")
        for _ in range(12):
            here = await ev("() => [Q.px, Q.py]")
            if here == far: break
            nxt = await ev("""f => { const w = Q.world, s = Q.scroll, r = flood(w, Q.px, Q.py, Q), vis = k => { const x = k % w.W, y = (k - x) / w.W, X = Q.ox + (x + 0.5) * Q.ts, Y = Q.oy + (y + 0.5) * Q.ts; return X > s.left && X < s.left + s.vw && Y > s.top && Y < s.top + s.ah ; };
              let best = null, bd = 1e9; for (const k of r.keys()) { if (!vis(k) || w.cells[k].t !== 'floor' || w.cells[k].item || w.cells[k].rest) continue; const x = k % w.W, y = (k - x) / w.W, d = Math.abs(x - f[0]) + Math.abs(y - f[1]); if (d < bd) { bd = d; best = [x, y]; } } return best; }""", far)
            await ev(TAP, nxt)
            await page.wait_for_function("t => Q.px === t[0] && Q.py === t[1] && !Q.busy", arg=nxt, timeout=15000)
            await page.wait_for_timeout(500)
        rec('walked', await ev("f => ({ at: [Q.px, Q.py], far: f, cam: [Q.scroll.cx, Q.scroll.cy] })", far))
        rec('cam moved', {'from': cam0, 'to': RESULTS['walked']['cam']})
        await page.screenshot(path=os.path.join(SHOTS, 'wild-2.png'))

        # the rest spot: a little low on sparks gets one back, once
        await ev("() => { Q.lits[0].sp = 1; Q.lits[1].sp = Q.lits[1].max; __toasts.length = 0; }")
        rest = await ev("() => [Q.world.rest.x, Q.world.rest.y]")
        await ev("r => { Q.px = r[0]; Q.py = r[1] + (Q.world.cells[(r[1] + 1) * Q.world.W + r[0]] && Q.world.cells[(r[1] + 1) * Q.world.W + r[0]].t === 'floor' ? 1 : 0); Q.fx = Q.px; Q.fy = Q.py; }", rest)
        # stepping onto it, from wherever the Glimmerkin is
        await page.wait_for_timeout(600)
        await ev(TAP, rest)
        await page.wait_for_function("t => Q.px === t[0] && Q.py === t[1] && !Q.busy", arg=rest, timeout=15000)
        rec('rested', await ev("() => ({ rested: Q.rested, sp: Q.lits.map(f => f.sp), max: Q.lits.map(f => f.max), toast: __toasts.filter(t => t.startsWith('Rest by the fire')) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'wild-3-rest.png'))
        await ev("() => { Q.lits[0].sp = 0; restStep(Q, Q.world.rest.y * Q.world.W + Q.world.rest.x); }")
        rec('rest once', await ev("() => Q.lits[0].sp"))

        # through the portal: the shards in hand, walk to the exit
        await ev("() => { Q.loot.shards = Q.world.need; updateQuestHud(); }")
        ex = await ev("() => [Q.world.exit.x, Q.world.exit.y]")
        await ev("e => { Q.px = e[0]; Q.py = e[1]; Q.fx = e[0]; Q.fy = e[1]; }", ex)
        await page.wait_for_timeout(700)
        nb = await ev("e => { const w = Q.world; for (const [dx, dy] of DIRS) { const x = e[0] + dx, y = e[1] + dy; if (x >= 0 && y >= 0 && x < w.W && y < w.H && passable(w, x, y, Q)) return [x, y]; } return null; }", ex)
        await ev("n => { Q.px = n[0]; Q.py = n[1]; Q.fx = n[0]; Q.fy = n[1]; }", nb)
        await page.wait_for_timeout(300)
        await ev(TAP, ex)
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=15000)
        rec('finished', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, quests: S.quests })"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('no wild world before the journey\'s third region', R['before'] == [0, 0]),
        ('from the third region, one portal is a wild world, never the region\'s own', all(x['n'] == 1 and x['notRegion'] for x in R['third region'])),
        ('the portal card says Wild world', R['card']),
        ('a realm still fits the screen', R['realm'] == {'scroll': False, 'W': 7}),
        ('a wild world is nine by thirteen and scrolls both ways, with the Glimmerkin on screen and a rest spot', R['wild']['W'] == 9 and R['wild']['H'] == 13 and R['wild']['scroll'] and R['wild']['spanX'] > 0 and R['wild']['spanY'] > 0 and R['wild']['onScreen'] and R['wild']['rest'] and 'Wild world' in R['wild']['label']),
        ('the map sits in the top panel, above the tiles and clear of the sound button', R['map place']['shown'] and R['map place']['inPanel'] and R['map place']['aboveTiles'] and R['map place']['clearOfSound']),
        ('the map stays clear at other phone sizes, with room left to play', all(R['map sizes'].values())),
        ('the top-right tile, where the map once sat, takes a tap', R['corner tap']),
        ('taps walk the Glimmerkin across the world as the view follows', R['walked']['at'] == R['walked']['far'] and R['cam moved']['from'] != R['cam moved']['to']),
        ('the rest spot gives a spark back to the little that was low, and none past full', R['rested']['rested'] and R['rested']['sp'][0] == 2 and R['rested']['sp'][1] == R['rested']['max'][1] and len(R['rested']['toast']) == 1),
        ('the rest spot works once', R['rest once'] == 0),
        ('a wild world is finished through its portal', R['finished']['h2'] == 'Through the portal'),
        ('no script errors', not errs),
    ])

asyncio.run(main())
