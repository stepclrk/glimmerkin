# Crossings (spec section 4.4.31) in a phone-sized headless browser: none before the eleventh quest, then the unlock
# sheet; some worlds with a broken bridge, some with a swamp, never a locked world or a journey's; the bridge shut until
# its planks are found, then mended by a tap; swamp tiles tested one at a time from beside them, firm ground walked and
# deep water not; a Tide little telling the tiles beside the Glimmerkin; both named at the top and told once.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4431; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
# many worlds as the game would make them: how many have a bridge, a swamp, or neither
COUNT = """n => { const out = { n: 0, bridge: 0, swamp: 0, either: 0 }; for (let s = 1; s <= n; s++) { const w = questWorld({ seed: s * 7919, biome: BIOMES[s % 6].id, size: ['nook', 'vale', 'realm'][s % 3], name: 'A' }, partyLittles());
  out.n++; if (w.bridge) out.bridge++; if (w.swamp) out.swamp++; if (w.bridge || w.swamp) out.either++; } return out; }"""
# a world with a bridge whose planks and near side can be walked to from the start with nothing in the way
FIND_BRIDGE = """() => { for (let s = 1; s < 9000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'vale', name: 'The Broken Vale' }, w = questWorld(P, partyLittles());
  if (!w.bridge || w.swamp || w.weather || w.rollers || w.rule === 'gloamglass' || w.rule === 'tidehollow' || w.rule === 'mossroot' || w.cells.some(c => c.enemy && c.enemy.walk)) continue;
  const r = flood(w, w.start.x, w.start.y, { bogSeen: null }); if (w.planks.every(p => r.has(p.y * w.W + p.x)) && nearIn(w, r, w.bridge.x, w.bridge.y) >= 0) return P; } return null; }"""
# a world with a swamp where, from the start, some tile can be stood on beside a hidden deep tile and some beside hidden firm ground
FIND_SWAMP = """() => { for (let s = 1; s < 9000; s++) { const P = { seed: s, biome: BIOMES[s % 6].id, size: 'vale', name: 'The Boggy Vale' }, w = questWorld(P, partyLittles());
  if (!w.swamp || w.bridge || w.weather || w.rollers || w.rule === 'tidehollow' || w.cells.some(c => c.enemy && c.enemy.walk)) continue;
  const seen = {}; w.cells.forEach((c, k) => { if (c.bog && !bogHidden(c)) seen[k] = 1; }); const r = flood(w, w.start.x, w.start.y, { bogSeen: seen });
  const beside = t => { for (const k of r.keys()) for (const [dx, dy] of DIRS) { const x = k % w.W + dx, y = (k - k % w.W) / w.W + dy; if (x < 0 || y < 0 || x >= w.W || y >= w.H) continue; const j = y * w.W + x, c = w.cells[j]; if (bogHidden(c) && c.t === t) return { from: k, k: j }; } return null; };
  const deep = beside('wall'), firm = beside('floor'), far = w.cells.findIndex((c, k) => bogHidden(c) && !DIRS.some(([dx, dy]) => k % w.W + dx === w.start.x && (k - k % w.W) / w.W + dy === w.start.y));
  if (deep && firm && far >= 0 && deep.from !== firm.k) return { P, deep, firm, far }; } return null; }"""
START = """P => { closeSheet(); S.pet.rest = 100; startQuest(P); __toasts.length = 0; }"""
TAP = "k => { const x = k % Q.world.W, y = (k - x) / Q.world.W; questTap({ x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts }); }"
AT = "k => !Q.walking && !Q.busy && Q.py * Q.world.W + Q.px === k"
PARTY = """ks => { const r = RNG(5); for (const k of ks) if (!S.littles.some(l => l.kind === k)) S.littles.push(newLittle(k, r)); S.party = ks.map(k => S.littles.find(l => l.kind === k).id); }"""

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
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'crossings'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        await ev(PARTY, ['bloom', 'ember', 'stone'])
        # before the eleventh quest: none; then the unlock sheet
        rec('before', await ev("n => { S.quests = 10; return (" + COUNT + ")(n); }", 120))
        rec('unlock', await ev("() => { S.quests = 11; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))
        rec('news', await ev("() => { const n = NEWS.find(x => x.title === 'Bridges and swamps'); return n && { v: n.v, need: n.need }; }"))
        rec('after', await ev("n => { S.quests = 20; return (" + COUNT + ")(n); }", 400))
        rec('kept out', await ev("""() => { let locked = 0, region = 0, rare = 0; for (let s = 1; s <= 150; s++) { const base = { seed: s * 31, biome: BIOMES[s % 6].id, size: 'vale', name: 'A' }, has = w => w.bridge || w.swamp ? 1 : 0;
          locked += has(questWorld(Object.assign({ locked: true, needs: ['bell'] }, base), partyLittles())); region += has(questWorld(Object.assign({ region: true }, base), partyLittles())); rare += has(questWorld(Object.assign({ rare: true }, base), partyLittles())); } return { locked, region, rare }; }"""))
        # a broken bridge: shut, its planks counted at the top, mended by a tap once they are all found
        P = await ev(FIND_BRIDGE)
        told0 = await ev("() => Object.assign({}, S.j.crossTold)")
        await ev(START, P); await page.wait_for_timeout(400)
        br = await ev("() => { const w = Q.world, k = w.bridge.y * w.W + w.bridge.x; return { k, planks: w.planks.map(p => p.y * w.W + p.x), exit: flood(w, Q.px, Q.py, Q).has(w.exit.y * w.W + w.exit.x), chip: document.querySelector('#q-rule').textContent, told: Object.assign({}, S.j.crossTold) }; }")
        br['told0'] = told0
        await page.screenshot(path=os.path.join(SHOTS, 'crossings-bridge.png'))
        await ev(TAP, br['k']); await page.wait_for_timeout(200)
        br['early'] = await ev("() => ({ open: !!Q.bridgeOpen, toast: __toasts[__toasts.length - 1] || '' })")
        for i, k in enumerate(br['planks']):
            await ev(TAP, k)
            await page.wait_for_function("n => Q.planks >= n && !Q.busy", arg=i + 1, timeout=20000)
        br['found'] = await ev("() => ({ planks: Q.planks, chip: document.querySelector('#q-rule').textContent, toast: __toasts.find(t => /every plank/.test(t)) || '', left: Q.world.cells.filter(c => c.item && c.item.k === 'plank').length })")
        await page.wait_for_function("!Q.walking && !Q.busy", timeout=20000)
        await ev(TAP, br['k'])
        await page.wait_for_function(AT, arg=br['k'], timeout=20000)
        br['mended'] = await ev("() => ({ open: Q.bridgeOpen, chip: document.querySelector('#q-rule').textContent, toasts: __toasts.slice(-2) })")
        await ev("() => { ui.toast.classList.remove('on'); }"); await page.wait_for_timeout(700)
        await page.screenshot(path=os.path.join(SHOTS, 'crossings-mended.png'))
        await ev("() => openRule()"); br['sheet'] = await ev("() => ui.sheet.textContent"); await ev("() => closeSheet()")
        # then on to the portal
        await ev("() => { Q.world.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; Q.doorLv = 1; Q.loot.shards = Q.world.need; updateQuestHud(); }")
        ek = await ev("() => Q.world.exit.y * Q.world.W + Q.world.exit.x")
        for _ in range(12):
            await ev(TAP, ek)
            try:
                await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Through the portal'", timeout=4000); break
            except Exception:
                pass
        br['finished'] = await ev("() => !ui.sheet.hidden && ui.sheet.querySelector('h2') ? ui.sheet.querySelector('h2').textContent : ''")
        await ev("() => closeSheet()")
        rec('bridge', br)
        # a swamp: hidden tiles are not walked; a far one asks you to stand beside it; deep water stays shut, firm ground opens
        F = await ev(FIND_SWAMP)
        await ev(START, F['P']); await page.wait_for_timeout(400)
        sw = await ev("() => { const w = Q.world, r = flood(w, Q.px, Q.py, Q); return { hidden: w.cells.filter((c, k) => c.bog && !Q.bogSeen[k]).length, walked: [...r.keys()].filter(k => w.cells[k].bog && !Q.bogSeen[k]).length, chip: document.querySelector('#q-rule').textContent, told: Object.assign({}, S.j.crossTold) }; }")
        await page.screenshot(path=os.path.join(SHOTS, 'crossings-swamp.png'))
        await ev(TAP, F['far']); await page.wait_for_timeout(200)
        sw['far'] = await ev("k => ({ seen: !!Q.bogSeen[k], toast: __toasts[__toasts.length - 1] || '' })", F['far'])
        async def stand(k):
            if not await ev(AT, k):
                await ev('k => walkTo(k)', k); await page.wait_for_function(AT, arg=k, timeout=20000)
        await stand(F['deep']['from'])
        await ev(TAP, F['deep']['k']); await page.wait_for_timeout(600)
        sw['deep'] = await ev("a => ({ seen: !!Q.bogSeen[a.k], stayed: Q.py * Q.world.W + Q.px === a.from, way: flood(Q.world, Q.px, Q.py, Q).has(a.k), tests: Q.bogTests })", F['deep'])
        firm_seen = await ev("k => !!Q.bogSeen[k]", F['firm']['k'])
        await stand(F['firm']['from'])
        await ev(TAP, F['firm']['k'])
        await page.wait_for_function(AT, arg=F['firm']['k'], timeout=20000)
        sw['firm'] = await ev("k => ({ seen: !!Q.bogSeen[k], on: Q.py * Q.world.W + Q.px === k })", F['firm']['k']); sw['firm']['hidden before'] = not firm_seen
        await ev("() => { ui.toast.classList.remove('on'); }"); await page.wait_for_timeout(1300)
        await page.screenshot(path=os.path.join(SHOTS, 'crossings-swamp-tested.png'))
        rec('swamp', sw)
        # a Tide little tells the tiles beside the Glimmerkin without a test
        await ev(PARTY, ['bloom', 'tide', 'stone'])
        await ev(START, F['P']); await page.wait_for_timeout(300)
        await stand(F['deep']['from'])
        rec('tide', await ev("a => ({ world: !!Q.world.swamp, wader: Q.wader, seen: !!Q.bogSeen[a.k], tests: Q.bogTests || 0 })", F['deep']))
        # told once each; an older save gets the field
        rec('older save', await ev("() => { delete S.j.crossTold; afterLoad(); return S.j.crossTold; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    B, W = R['bridge'], R['swamp']
    finish([
        ('no crossings before the eleventh quest', R['before']['either'] == 0 and R['before']['n'] == 120),
        ('the unlock sheet tells of bridges and swamps', 'Bridges and swamps' in R['unlock']),
        ('what\'s new tells of them to players who have them', R['news'] == {'v': 88, 'need': 'crossings'}),
        ('some worlds have a bridge, some a swamp, most neither', R['after']['bridge'] >= 20 and R['after']['swamp'] >= 20 and 0.12 < R['after']['either'] / R['after']['n'] < 0.5),
        ('never in a locked world, a journey\'s or a rare one', R['kept out'] == {'locked': 0, 'region': 0, 'rare': 0}),
        ('a broken bridge shuts the way to the portal', B['exit'] is False and B['early']['open'] is False and 'broken bridge' in B['early']['toast']),
        ('the planks are counted at the top', 'Planks 0 of 2' in B['chip'] and 'Planks 2 of 2' in B['found']['chip'] and B['found']['left'] == 0),
        ('the last plank says to tap the bridge', 'Tap the broken bridge' in B['found']['toast']),
        ('a tap mends it and the Glimmerkin walks across', B['mended']['open'] is True and 'Bridge mended' in B['mended']['chip'] and 'The bridge is mended.' in B['mended']['toasts']),
        ('the rule sheet explains the bridge', 'A broken bridge' in B['sheet']),
        ('the bridge is told once', 'bridge' not in B['told0'] and B['told'].get('bridge') == 1),
        ('a world with a bridge is finished through its portal', B['finished'] == 'Through the portal'),
        ('untested swamp tiles are never walked', W['hidden'] > 0 and W['walked'] == 0 and 'Swamp' in W['chip']),
        ('a far tile asks to be tested from beside it', W['far']['seen'] is False and 'Stand next to a tile' in W['far']['toast']),
        ('deep water stays shut and costs nothing', W['deep'] == {'seen': True, 'stayed': True, 'way': False, 'tests': 1}),
        ('firm ground is walked once tested', W['firm'] == {'seen': True, 'on': True, 'hidden before': True}),
        ('the swamp is told once', W['told'].get('swamp') == 1),
        ('a Tide little tells the tiles beside you', R['tide'] == {'world': True, 'wader': True, 'seen': True, 'tests': 0}),
        ('an older save gets the new field', R['older save'] == {}),
        ('no errors in the page', not errs),
    ])
asyncio.run(main())
