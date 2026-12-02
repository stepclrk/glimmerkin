# Things that move (spec section 4.4.19) in a phone-sized headless browser: none before the tenth quest, then the
# unlock sheet; a wandering gloom walking its beat, never onto the Glimmerkin, still while a sheet is open, and in the
# way when a walk meets it; a rolling boulder that waits while the Glimmerkin stands where it crosses and lets a walk
# across pass; and a lost little that follows once found and brings 10 stardust home through the portal.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4419; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
FIND = """() => { for (let s = 1; s < 4000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'realm', name: 'Shifting Hollow' }; if (journeyErrand(P)) continue;
  const w = questWorld(P, partyLittles()); if (w.rollers && w.lost && w.cells.some(c => c.enemy && c.enemy.walk)) return P; } return null; }"""
WAND = "() => { const m = Q.wand[0], e = Q.world.cells[m.k].enemy; return { k: m.k, i: e.walk.i, beat: e.walk.beat }; }"
TAP = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); }"
PUT = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; Q.px = x; Q.py = y; Q.fx = x; Q.fy = y; Q.trail = [k, k, k, k]; }"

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
        await ev("""() => { closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'movers'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")

        # before the tenth quest, nothing moves; at ten, the unlock sheet
        await ev("() => { S.quests = 20; }")
        P = await ev(FIND)
        rec('before', await ev("P => { S.quests = 9; const w = questWorld(P, partyLittles()); return { open: movesOpen(), wand: w.cells.some(c => c.enemy && c.enemy.walk), roll: !!w.rollers, lost: !!w.lost }; }", P))
        rec('unlock', await ev("() => { S.quests = 10; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))

        # a world with all three, its other gloom and blockers out of the way
        await ev("P => { S.quests = 20; S.pet.rest = 100; startQuest(P); Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; if (c.enemy && !c.enemy.walk) c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; }", P)
        await page.wait_for_timeout(1000)
        rec('first told', await ev("() => __toasts.filter(t => /short beat|rolls across|lost little/.test(t))"))
        # the wandering gloom walks its beat
        w0 = await ev(WAND)
        seen = set([w0['k']])
        for _ in range(8):
            await page.wait_for_timeout(450); seen.add((await ev(WAND))['k'])
        rec('beat walked', {'seen': sorted(seen), 'beat': sorted(w0['beat'])})
        await page.screenshot(path=os.path.join(SHOTS, 'movers-1.png'))
        # still while a sheet is open
        await ev("() => openSheet('<h2>Hold</h2>')")
        a = await ev(WAND); await page.wait_for_timeout(2600); bb = await ev(WAND); await ev("() => closeSheet()")
        rec('held', a['k'] == bb['k'])
        # never onto the Glimmerkin: stand on the next tile of its beat and it turns
        st = await ev("""() => { const m = Q.wand[0], e = Q.world.cells[m.k].enemy, B = e.walk, n = B.i + B.dir >= 0 && B.i + B.dir < B.beat.length ? B.i + B.dir : B.i - B.dir; return B.beat[n]; }""")
        await ev(PUT, st)
        steps = []
        for _ in range(6):
            await page.wait_for_timeout(400); steps.append((await ev(WAND))['k'])
        rec('never onto', {'stand': st, 'gloom': steps})
        # a walk that meets it is stopped, and says why
        await ev("() => { __toasts.length = 0; }")
        blocked = await ev("""() => { const m = Q.wand[0], k = m.k, w = Q.world; return wanderToast(Q, k) || __toasts.slice(-1)[0]; }""")
        rec('in the way', blocked)

        # the rolling boulder: standing on its crossing, it waits in its hole
        R = await ev("() => { const o = Q.rolls[0]; return { a: o.a, k: o.k, b: o.b }; }")
        await ev("() => { Q.wand = null; }")   # the gloom stands aside for this part
        await ev(PUT, R['k'])
        await page.wait_for_timeout(600)
        rec('waits', await ev("() => { const o = Q.rolls[0]; return { moving: o.moving, p: o.p }; }"))
        await page.wait_for_timeout(2400)
        rec('still waits', await ev("k => ({ on: rollerAt(Q, k), p: Q.rolls[0].p })", R['k']))
        # stepping off, it rolls again; a walk across its crossing waits for it and goes on
        nb = await ev("""R => { const w = Q.world, x = R.k % w.W, y = (R.k - x) / w.W, d = R.b - R.k === 1 || R.k - R.b === 1 ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
          const sides = d.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < w.W && b < w.H && passable(w, a, b, Q)); return sides.map(([a, b]) => b * w.W + a).map(k => { w.cells[k].item = null; return k; }); }""", R)
        await ev(PUT, nb[0])
        await page.wait_for_function("() => Q.rolls[0].moving", timeout=8000)
        rec('rolls again', True)
        crossed = []
        for _ in range(3):
            await page.wait_for_function("k => rollerAt(Q, k)", arg=R['k'], timeout=8000)
            await ev(TAP, nb[1]); crossed.append(await ev("() => [Q.px, Q.py]"))
            await page.wait_for_function("t => Q.py * Q.world.W + Q.px === t && !Q.walking", arg=nb[1], timeout=8000)
            await ev(PUT, nb[0])
        rec('crossed', len(crossed))
        await page.screenshot(path=os.path.join(SHOTS, 'movers-2.png'))

        # the lost little: walk to it, it follows, and goes home through the portal for 10 stardust
        lk = await ev("() => Q.world.lost.y * Q.world.W + Q.world.lost.x")
        await ev("""k => { const w = Q.world, x = k % w.W, y = (k - x) / w.W; for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w.W && b < w.H && passable(w, a, b, Q)) { Q.px = a; Q.py = b; Q.fx = a; Q.fy = b; return; } } }""", lk)
        await page.wait_for_timeout(300)
        await ev(TAP, lk)
        await page.wait_for_function("k => Q.py * Q.world.W + Q.px === k && !Q.walking", arg=lk, timeout=8000)
        rec('found', await ev("() => ({ lost: !!Q.lost, kid: Q.lostKid, toast: __toasts.filter(t => t.startsWith('A lost ') && t.includes('It follows you now')).length })"))
        await page.wait_for_timeout(500)
        await page.screenshot(path=os.path.join(SHOTS, 'movers-3-lost.png'))
        dust0 = await ev("() => S.dust")
        await ev("() => { Q.loot.shards = Q.world.need; Q.loot.dust = 0; finishQuest(true); }")
        rec('home', await ev("d => ({ text: ui.sheet.textContent.includes('found its way home: 10 stardust'), lostHome: S.j.lostHome, dust: S.dust - d })", dust0))
        # an older save gets the new fields
        rec('older save', await ev("() => { delete S.j.moveTold; delete S.j.lostHome; afterLoad(); return { told: !!S.j.moveTold, home: S.j.lostHome }; }"))
        await b.close()

    R2 = RESULTS
    rec('errors', errs)
    finish([
        ('nothing moves before the tenth quest', R2['before'] == {'open': False, 'wand': False, 'roll': False, 'lost': False}),
        ('the unlock sheet tells of things that move', 'Things that move' in R2['unlock']),
        ('the first of each is explained', len(R2['first told']) >= 1),
        ('the wandering gloom walks along its beat, and only there', len(R2['beat walked']['seen']) >= 2 and set(R2['beat walked']['seen']) <= set(R2['beat walked']['beat'])),
        ('it stays put while a sheet is open', R2['held']),
        ('it never steps onto the Glimmerkin', R2['never onto']['stand'] not in R2['never onto']['gloom']),
        ('a walk that meets it says why', 'wandering gloom is in the way' in (R2['in the way'] or '')),
        ('the boulder waits while the Glimmerkin stands on its crossing', not R2['still waits']['on'] and R2['still waits']['p'] in (0, 2)),
        ('it rolls again once the way is clear', R2['rolls again']),
        ('walks across its crossing wait for it and go on', R2['crossed'] == 3),
        ('the lost little follows once found', R2['found']['lost'] and R2['found']['kid'] and R2['found']['toast'] == 1),
        ('it brings 10 stardust home through the portal', R2['home']['text'] and R2['home']['lostHome'] == 1),
        ('an older save loads with the new fields', R2['older save'] == {'told': True, 'home': 0}),
        ('no script errors', not errs),
    ])

asyncio.run(main())
