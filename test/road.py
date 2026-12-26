# The long road (spec section 4.4.33) in a phone-sized headless browser: nothing before the eighteenth quest, then the
# unlock sheet and a tile in Where to?; setting out costs Rest once; sparks carried on to the next world with the top-up;
# the camp between worlds that has to be answered, and its gifts; the hint when nobody has a spark; heading home part way
# with everything kept and the best walk recorded; a walk ended from a camp; the journal; an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4433; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
WIN = "() => { Q.lits.forEach(f => { f.sp = 1; }); Q.loot.shards = Q.world.need; arriveExit(); }"
CAMP = "!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent.startsWith('Camp after world')"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'ERR_NAME' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("""() => { window.__fast = true; closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'road'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        rec('before', await ev("() => { S.quests = 17; openQuestSheet(); const t = !!ui.sheet.querySelector('[data-do=\"road\"]'); closeSheet(); return { open: roadOpen(), tile: t }; }"))
        rec('unlock', await ev("() => { S.quests = 18; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))

        # Where to? has the tile, and it opens the road's sheet
        await ev("() => openQuestSheet()")
        await page.click('[data-do="road"]')
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent === 'The long road'")
        rec('sheet', await ev("() => ui.sheet.textContent"))
        await page.screenshot(path=os.path.join(SHOTS, 'road-1.png'))
        await page.click('[data-do="go"]')
        await page.wait_for_function("Q && Q.road === 1", timeout=8000)
        rec('world 1', await ev("() => ({ rest: Math.round(S.pet.rest), size: Q.world.size, hud: document.querySelector('#q-biome').textContent, sp: Q.lits.map(f => f.sp), max: Q.lits.map(f => f.max), told: __toasts.some(t => t.startsWith('The long road begins')) })"))

        # finished: a camp that has to be answered
        await ev(WIN)
        await page.wait_for_function(CAMP, timeout=8000)
        await page.screenshot(path=os.path.join(SHOTS, 'road-2.png'))
        rec('camp', await ev("() => ({ scene, lock: ui.sheet.dataset.lock, boons: [...ui.sheet.querySelectorAll('[data-do=\"boon\"]')].map(e => e.dataset.id), dust: ROAD.dust, worlds: S.road.worlds })"))
        await ev("() => { backStep(); ui.scrim.click(); }")
        rec('camp stays', await ev("() => !ui.sheet.hidden && !!ROAD"))
        # take Berry snack where offered, otherwise the first gift
        await ev("() => { const bs = [...ui.sheet.querySelectorAll('[data-do=\"boon\"]')]; const x = bs.find(e => e.dataset.id === 'snack') || bs[0]; window.__boon = x.dataset.id; x.click(); }")
        await page.wait_for_function("Q && Q.road === 2", timeout=8000)
        rec('world 2', await ev("() => ({ boon: __boon, rest: Math.round(S.pet.rest), sp: Q.lits.map(f => f.sp), max: Q.lits.map(f => f.max), rally: Q.rally, hud: document.querySelector('#q-biome').textContent })"))
        rec('hint', await ev("() => { Q.lits.forEach(f => { f.sp = 0; }); Q.rally = false; updateQuestHud(); return document.querySelector('#q-hint').textContent; }"))

        # heading home part way: everything kept, the best walk recorded
        await ev("() => { Q.loot.dust = 10; Q.loot.berries = { bloom: 2 }; window.__d0 = S.dust; window.__b0 = S.pantry.bloom || 0; }")
        await page.click('[data-q="leave"]')
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.textContent.includes('The road ends here')")
        rec('leave', await ev("() => ui.sheet.textContent"))
        await page.click('[data-do="go"]')
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent === 'Home from the long road'", timeout=8000)
        await page.screenshot(path=os.path.join(SHOTS, 'road-3.png'))
        rec('home', await ev("() => ({ t: ui.sheet.textContent, scene, road: S.road, walk: ROAD, gained: S.dust - __d0, berries: (S.pantry.bloom || 0) - __b0 })"))

        # a second walk, ended from the camp after going further: the bonus for a new best
        await ev("() => { closeSheet(); S.pet.rest = 100; roadBegin(); }")
        await page.wait_for_function("Q && Q.road === 1")
        for d in (1, 2):
            await ev(WIN)
            await page.wait_for_function(CAMP, timeout=8000)
            if d == 1:
                await ev("() => ui.sheet.querySelector('[data-do=\"boon\"]').click()")
                await page.wait_for_function("Q && Q.road === 2", timeout=8000)
        await ev("() => ui.sheet.querySelector('[data-do=\"home\"]').click()")
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent === 'Home from the long road'", timeout=8000)
        rec('second', await ev("() => ({ t: ui.sheet.textContent, road: S.road })"))
        rec('journal', await ev("() => { closeSheet(); openJournal('worlds'); return ui.sheet.textContent; }"))
        rec('older save', await ev("() => { closeSheet(); delete S.road; afterLoad(); return S.road; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    w1, w2 = R['world 1'], R['world 2']
    carried = [min(m, 1 + 2 + (2 if w2['boon'] == 'snack' else 1 if w2['boon'] == 'lantern' else 0)) for m in w2['max']]
    finish([
        ('no long road before the eighteenth quest', R['before'] == {'open': False, 'tile': False}),
        ('the unlock sheet tells of the long road', 'The long road' in R['unlock']),
        ('the sheet says sparks carry on and nothing is lost', 'Sparks are not refilled' in R['sheet'] and 'Nothing at home is ever lost' in R['sheet']),
        ('setting out costs 25 Rest', w1['rest'] == 75),
        ('the first world is a nook, named in the top panel', w1['size'] == 'nook' and w1['hud'].startswith('Long road, world 1')),
        ('the first world says sparks are not refilled', w1['told']),
        ('a finished world leads to a camp that has to be answered', R['camp']['scene'] == 'quest' and R['camp']['lock'] == '1' and len(R['camp']['boons']) == 3),
        ('neither back nor a tap outside closes the camp', R['camp stays']),
        ('the world pays into the walk', R['camp']['dust'] > 0 and R['camp']['worlds'] == 1),
        ('the second world costs no Rest', w2['rest'] == 75),
        ('sparks carry on with the top-up and the gift', w2['sp'] == carried),
        ('no Rally on the road without a horn', w2['rally'] == (w2['boon'] == 'horn')),
        ('the hint says what to do with no sparks', R['hint'].startswith('Out of sparks')),
        ('heading home says the road ends', 'The road ends here' in R['leave']),
        ('home part way keeps the walk, half the world and its berries', R['home']['scene'] == 'home' and R['home']['walk'] is None and R['home']['gained'] >= R['camp']['dust'] + 5 and R['home']['berries'] == 2),
        ('the best walk is recorded', R['home']['road']['best'] == 1 and R['home']['road']['runs'] == 1),
        ('a further walk ended at a camp pays the new best', 'Further than ever before: 2 worlds' in R['second']['t'] and R['second']['road']['best'] == 2 and R['second']['road']['runs'] == 2 and R['second']['road']['worlds'] == 3),
        ('the journal keeps the record', 'Best walk: 2 worlds' in R['journal']),
        ('an older save loads', R['older save'] == {'best': 0, 'runs': 0, 'worlds': 0}),
        ('no script errors', not errs),
    ])

asyncio.run(main())
