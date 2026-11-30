# The glooms' cottage (spec section 4.4.28) in a phone-sized headless browser: no cottage before the last chapter or
# with no gloom calmed; after it, the cottage with up to three calmed kinds outside, told once on walking in; a tap on a
# gloom says where it was met; a tap on the cottage lists every kind; an older village loads.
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

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 3; S.elders = [mk('Ember', 111, 'ember'), mk('Moss', 222, 'bloom')]; afterLoad(); window.fairDow = () => 3; window.eveHour = () => 12; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }", ELDER)
        rec('news', await ev("() => NEWS.some(n => n.v === 67 && n.title === 'The glooms\\' cottage')"))
        # five chapters told: no cottage yet
        await ev("() => { ensureStory(); S.story.told = CHAPTERS.length - 1; S.calmed = [{ g: 0, b: 'emberfall', at: 1 }, { g: 1, b: 'mossroot', at: 2 }]; S.j.calmed = 2; enterVillage(); }")
        await page.wait_for_timeout(300)
        rec('before', await ev("() => ({ open: gcotOpen(), spot: VL.spots.some(s => s.kind === 'gcot') })"))
        await ev("() => leaveVillage()")
        # every chapter told, but no gloom calmed: no cottage
        rec('none calmed', await ev("() => { S.story.told = CHAPTERS.length; const c = S.calmed; S.calmed = []; const o = gcotOpen(); S.calmed = c; return o; }"))
        # the last chapter: the cottage, told once
        await ev("() => { S.calmed.push({ g: 2, b: 'cloudspire', at: 3 }, { g: 0, b: 'stonesong', at: 4 }, { g: 3, b: 'tidehollow', at: 5 }); S.j.calmed = 5; __toasts.length = 0; enterVillage(); }")
        await page.wait_for_timeout(400)
        rec('open', await ev("() => ({ open: gcotOpen(), cot: VL.spots.filter(s => s.kind === 'gcot').length, glooms: VL.spots.filter(s => s.kind === 'gloom').map(s => s.g), kinds: gcotKinds(), toast: __toasts.some(t => t.startsWith('The glooms you calmed have moved')), told: S.village.gloomsTold })"))
        await page.screenshot(path=os.path.join(SHOTS, 'gcottage-1.png'))
        await ev("() => { leaveVillage(); __toasts.length = 0; enterVillage(); }"); await page.wait_for_timeout(300)
        rec('told once', await ev("() => !__toasts.some(t => t.startsWith('The glooms you calmed have moved'))"))
        # a tap on a gloom, and on the cottage
        rec('gloom tap', await ev("() => { __toasts.length = 0; const s = VL.spots.find(s => s.kind === 'gloom' && s.g === 0); villageTap({ x: s.x, y: s.y }); return __toasts.slice(); }"))
        rec('cottage tap', await ev("() => { const s = VL.spots.find(s => s.kind === 'gcot'); villageTap({ x: s.x, y: s.y }); return { h2: ui.sheet.querySelector('h2').textContent, rows: ui.sheet.querySelectorAll('.list .card').length, text: ui.sheet.textContent }; }"))
        await page.wait_for_timeout(400)
        await page.screenshot(path=os.path.join(SHOTS, 'gcottage-2-sheet.png'))
        rec('old village', await ev("() => { closeSheet(); delete S.village.gloomsTold; afterLoad(); return S.village.gloomsTold === undefined && !!S.village.roles; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    o = R['open']
    finish([
        ('what\'s new tells of the glooms\' cottage', R['news']),
        ('no cottage before the last chapter', not R['before']['open'] and not R['before']['spot']),
        ('no cottage with no gloom calmed', not R['none calmed']),
        ('after the last chapter, the cottage with the three kinds most lately calmed outside', o['open'] and o['cot'] == 1 and o['glooms'] == [3, 0, 2] and o['kinds'] == [3, 0, 2, 1]),
        ('the move is told on walking in, once', o['toast'] and o['told'] == 1 and R['told once']),
        ('a tap on a gloom says where it was met', any('Cinder Gloom, met in Stonesong' in t for t in R['gloom tap'])),
        ('a tap on the cottage lists every kind', R['cottage tap']['h2'] == 'The glooms\' cottage' and R['cottage tap']['rows'] == 4 and '5 glooms calmed' in R['cottage tap']['text']),
        ('an older village loads', R['old village']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
