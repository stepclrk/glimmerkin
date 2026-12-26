# Drives the six-form crest in a phone-sized headless browser: the moment the family has every Mythic form, its gift,
# tapping the crest, the six-form circlet on the Glimmerkin and the elder, and an older save that already had all six.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4242; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright

# Five elders with five forms; the Glimmerkin is one bond level short of Mythic and leans to the sixth, Starlantern.
FAMILY = """(forms) => {
  closeSheet(); S.quests = 60; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.dust = 100; S.pet.asleep = false; S.pet.form = null;
  const E = (name, seed, form) => ({ name, seed, xp: 99999, diet: {}, marks: [], form, tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 40 });
  S.elders = forms.map((f, i) => E(['Ember', 'Moss', 'Wren', 'Pebble', 'Gust', 'Lumen'][i], 100 + i, f)); S.gen = S.elders.length + 1;
  S.pet.xp = petNeed(9) - 2; S.pet.ate = { glow: 60 }; S.pet.diet = { glow: 2 }; S.pet.visits = {}; S.crest = null; S.wardrobe = S.wardrobe.filter(id => id !== 'circlet');
  S.reg.i = 0; S.heir = null; scene = 'home'; setSceneUI(); rebuildHome(); save(); return { gen: S.gen, crest: hasCrest() };
}"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_timeout(800)
        ev = page.evaluate
        # five forms: no crest, nothing to tap
        rec('five', await ev(FAMILY, ['ember', 'bloom', 'tide', 'stone', 'gale']))
        await page.wait_for_timeout(300)
        rec('five crest', await ev("({ at: home.crestAt, crest: S.crest, hit: homeHit({ x: home.cx, y: home.gy - home.baseS * 2.02 }), btn: !document.getElementById('btn-crest').hidden })"))
        # becoming Mythic as the sixth form: the moment, with its gift
        await ev("closeSheet(); gainXp(10)")
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'The whole family'", timeout=8000)
        rec('moment', await ev("({ form: S.pet.form, dust: S.dust, circlet: S.wardrobe.includes('circlet'), crest: S.crest, cells: document.querySelectorAll('#sheet .grid .cell').length, text: document.querySelector('#sheet p').textContent })"))
        await page.screenshot(path=SHOTS + '/c1_moment.png')
        await page.click('#sheet [data-do="ok"]')
        await page.wait_for_function("ui.sheet.hidden && !document.getElementById('btn-crest').hidden")
        # tapping the crest opens its sheet
        # it hangs in the top panel, beside the level (4.3.12), not over the nest
        rec('crest hit', await ev("({ k: home.crestAt ? 'sky' : 'crest', hud: (() => { const r = document.getElementById('btn-crest').getBoundingClientRect(), t = document.getElementById('stage-tag').getBoundingClientRect(); return r.width > 0 && r.left >= t.right - 2 && Math.abs((r.top + r.bottom) / 2 - (t.top + t.bottom) / 2) < 8; })() })"))
        await page.click('#btn-crest')
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'The six-form crest'", timeout=5000)
        rec('crest sheet', await ev("({ cells: [...document.querySelectorAll('#sheet .grid .cell em')].map(e => e.textContent), text: document.querySelector('#sheet p').textContent })"))
        await page.screenshot(path=SHOTS + '/c2_crest.png')
        await ev("closeSheet()")
        # the circlet in the wardrobe, worn by the Glimmerkin and by the elder
        await ev("openWardrobe('pet')")
        rec('wardrobe', await ev("[...document.querySelectorAll('#sheet [data-do=\"wear\"]')].map(b => b.dataset.id).includes('circlet')"))
        await page.click('#sheet [data-do="wear"][data-id="circlet"]')
        rec('worn', await ev("S.pet.wear"))
        await ev("openWardrobe('elder')"); await page.click('#sheet [data-do="wear"][data-id="circlet"]')
        rec('elder worn', await ev("elder().wear"))
        await ev("closeSheet()"); await page.wait_for_timeout(400)
        await page.screenshot(path=SHOTS + '/c3_circlet.png')
        rec('journal', await ev("(() => { openJournal(); const t = document.querySelector('#sheet').textContent; closeSheet(); return t.includes('six-form crest hangs over the nest, since') && t.includes('Six-form circlet'); })()"))
        # no second gift: a reload, or another Glimmerkin becoming Mythic, leaves the crest as it was
        before = await ev("S.dust")
        await ev("afterLoad(); checkCrest()")
        rec('no second gift', await ev("({ dust: S.dust, told: S.crest.told, n: S.wardrobe.filter(id => id === 'circlet').length })"))
        # an older save that already had all six forms: the gift at load, the moment at start-up
        rec('older save', await ev("""(() => { closeSheet(); S.elders.push({ name: 'Lumen', seed: 106, xp: 99999, diet: {}, marks: [], form: 'glow', tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 40 });
          S.pet.form = null; S.pet.xp = 0; delete S.crest; S.wardrobe = S.wardrobe.filter(id => id !== 'circlet'); delete S.pet.wear; delete elder().wear; S.dust = 50; afterLoad();
          return { crest: !!S.crest, by: S.crest && S.crest.by, told: S.crest && S.crest.told, dust: S.dust, circlet: S.wardrobe.includes('circlet') }; })()"""))
        rec('start-up', await ev("(() => { scene = 'home'; const shown = introOnStart(); return { shown, title: document.querySelector('#sheet h2').textContent, told: S.crest.told }; })()"))
        await ev("closeSheet()")
        rec('once', await ev("tellStory()"))
        await b.close()
    R = RESULTS
    finish([
        ('five forms: no crest', R['five']['crest'] is False and R['five crest']['at'] is None and R['five crest']['crest'] is None and (R['five crest']['hit'] or {}).get('k') != 'crest' and not R['five crest']['btn']),
        ('sixth form', R['moment']['form'] == 'glow'),
        ('moment gift (with 40 for the new form, 4.2.5)', R['moment']['dust'] == 440 and R['moment']['circlet'] and R['moment']['cells'] == 6),
        ('moment names who', R['moment']['crest']['by'] in R['moment']['text'] and R['moment']['crest']['form'] == 'glow' and R['moment']['crest']['told'] and 'Starlantern' in R['moment']['text']),
        ('crest tap', (R['crest hit'] or {}).get('k') == 'crest' and R['crest hit']['hud'] and R['crest sheet']['cells'] == ['Ember', 'Wren', 'Pebble', 'Moss', 'Gust', R['moment']['crest']['by']] and 'finished the set on' in R['crest sheet']['text']),
        ('circlet in wardrobe', R['wardrobe'] and R['worn'] == {'head': 'circlet'} and R['elder worn'] == {'head': 'circlet'}),
        ('journal', R['journal']),
        ('no second gift', R['no second gift']['dust'] == before and R['no second gift']['n'] == 1),
        ('older save gift', R['older save']['crest'] and R['older save']['by'] == 'Lumen' and R['older save']['told'] is False and R['older save']['dust'] == 350 and R['older save']['circlet']),
        ('older save moment', R['start-up']['shown'] and R['start-up']['title'] == 'The whole family' and R['start-up']['told']),
        ('told once', R['once'] is False),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
