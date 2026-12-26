# Drives the form compass in a phone-sized headless browser: tapping the stage, the race between the six forms and
# what would take the lead, the heads-up one level before Mythic, the portals' form lines in Where to?, the
# Prismheart's checklist, the journal's button, How it works and an older save.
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

# A first-generation Glimmerkin one bond level short of 9, leaning towards the Tidecaller.
SETUP = """(lv) => {
  closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 1; S.elders = []; S.crest = null; S.heir = null;
  S.pet.asleep = false; S.pet.rest = 100; S.pet.form = null; S.pet.nine = false; S.pet.xp = petNeed(lv) - 1;
  S.pet.diet = { tide: 1.5 }; S.pet.ate = { tide: 6, stone: 3, gale: 2 }; S.j.biomes = { tidehollow: 2, stonesong: 2 };
  scene = 'home'; setSceneUI(); rebuildHome(); updateHud(); return { level: petLevel(S.pet.xp), lean: formNow(S.pet) };
}"""
SHEET = "document.querySelector('#sheet').hidden ? '' : document.querySelector('#sheet').textContent"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'fonts.g' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_timeout(800)
        ev = page.evaluate
        rec('set up', await ev(SETUP, 8))
        # reaching level 9 at the nest brings the heads-up, once
        await ev("gainXp(3)")
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('One level to go')", timeout=5000)
        rec('heads-up', await ev("({ text: " + SHEET + ", nine: S.pet.nine, level: petLevel(S.pet.xp) })"))
        await page.screenshot(path=SHOTS + '/c1_heads_up.png')
        await ev("closeSheet(); gainXp(1)"); await page.wait_for_timeout(1500)
        rec('heads-up again', await ev("({ shown: " + SHEET + ".includes('One level to go'), due: aheadDue(), again: tellAhead() })"))
        # tapping the stage opens the compass
        await ev("closeSheet()"); await page.wait_for_timeout(200)
        box = await page.locator('#stage-tag').bounding_box()
        await page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Which form it becomes')", timeout=5000)
        rec('compass', await ev("(() => { const t = " + SHEET + ", rows = [...document.querySelectorAll('#sheet .card')].map(c => c.querySelector('strong').textContent); return { lean: t.includes('leans towards the Tidecaller'), notHad: t.includes('a form the family does not have yet'), ahead: /Ahead by \\d+\\./.test(t), catchUp: /\\d+ Pebblenuts?, or \\d+ Stonesong worlds?, would take the lead/.test(t), rows, icons: document.querySelectorAll('#sheet canvas[data-ic^=\"form:\"]').length, lead: !!document.querySelector('#sheet .card.lead') }; })()"))
        await page.screenshot(path=SHOTS + '/c2_compass.png')
        # the catch-up is right: that many Pebblenuts do put the Cairnheart in the lead, one fewer does not
        rec('catch-up', await ev("(() => { const c = formCatchUp('stone'); return { n: c.n, at: formAfter('stone', c.n, 0), before: formAfter('stone', c.n - 1, 0), v: c.v, atV: formAfter('stone', 0, c.v), beforeV: formAfter('stone', 0, c.v - 1) }; })()"))
        # Where to? names the form each portal pulls towards
        await ev("closeSheet(); openQuestSheet()"); await page.wait_for_timeout(300)
        rec('where to', await ev("(() => { const cards = [...document.querySelectorAll('#sheet .card[data-do=\"go\"]')], marks = cards.map(c => { const m = c.querySelector('.fmark'), ic = c.querySelector('canvas[data-ic^=\"biome:\"]'); return { mark: m ? m.textContent : null, biome: ic ? ic.dataset.ic.slice(6) : null }; }); return { marks, right: marks.every(o => !o.biome || (o.mark && o.mark.includes(FORMS[BIOMES.find(b => b.id === o.biome).el].name))) }; })()"))
        await ev("(() => { const m = document.querySelector('#sheet .fmark'); if (m) m.scrollIntoView({ block: 'center' }); })()")
        await page.screenshot(path=SHOTS + '/c3_where_to.png')
        # too young for the marks
        await ev(SETUP, 5); await ev("openQuestSheet()"); await page.wait_for_timeout(200)
        rec('young', await ev("document.querySelectorAll('#sheet .fmark').length"))
        # becoming a Mythic: the compass names its form, and the marks go
        await ev(SETUP, 9); await ev("S.pet.nine = true; gainXp(petNeed(9))"); await page.wait_for_timeout(300)
        await ev("closeSheet(); openCompass()")
        rec('mythic', await ev("({ form: S.pet.form, became: " + SHEET + ".includes('is a Tidecaller'), family: " + SHEET + ".includes('The family has') })"))
        await ev("closeSheet(); openQuestSheet()"); await page.wait_for_timeout(200)
        rec('mythic marks', await ev("[...document.querySelectorAll('#sheet .fmark')].map(e => e.textContent)"))
        # under the crest: the Prismheart's checklist
        await ev(SETUP, 9)
        await ev("""(() => { const E = (name, seed, form) => ({ name, seed, xp: 99999, diet: {}, marks: [], form, tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 40 });
          S.elders = ELS.map((f, i) => E(['Ember', 'Wren', 'Pebble', 'Moss', 'Gust', 'Lumen'][i], 100 + i, f)); S.gen = 7; S.crest = { at: Date.now() - 864e5, by: 'Lumen', form: 'glow', told: true };
          S.pet.born = Date.now(); S.pet.visits = { tidehollow: 2, stonesong: 1 }; S.pet.ate = { ember: 5, tide: 6, stone: 4, bloom: 5, gale: 4, glow: 2 }; openCompass(); })()""")
        rec('prism', await ev("(() => { const t = " + SHEET + "; return { list: t.includes('The Prismheart'), least: t.includes('The least eaten is Glowdrop, 2 of 4'), share: t.includes('2 against 6, so Glowdrop needs 3 more'), worlds: t.includes('Every world type visited: 2 of 6. Still to visit: Mossroot, Emberfall, Cloudspire, Gloamglass'), ticks: document.querySelectorAll('#sheet .ptick.ok').length, had: t.includes('the family has it: Pebble') }; })()"))
        await page.screenshot(path=SHOTS + '/c4_prism.png')
        # the journal's button, and back
        await ev("closeSheet(); openJournal('family')"); await page.wait_for_timeout(300)
        await page.locator('#sheet [data-do="compass"]').click(); await page.wait_for_timeout(300)
        rec('journal', await ev("({ compass: " + SHEET + ".includes('Mythic forms'), back: " + SHEET + ".includes('Back to the journal') })"))
        await page.locator('#sheet .btns [data-do="ok"]').click(); await page.wait_for_timeout(300)
        rec('journal back', await ev("!!document.querySelector('#sheet .jpage[data-page=\"family\"]:not([hidden])')"))
        # How it works and What's new
        await ev("closeSheet(); openHelp()"); await page.wait_for_timeout(200)
        rec('help', await ev(SHEET + ".includes('for the form compass')"))
        rec('news', await ev("NEWS.some(n => n.v === 93 && n.title === 'The form compass')"))
        # an older save: no field, the default, and the heads-up at start-up for one already at level 9
        rec('older save', await ev("(() => { closeSheet(); delete S.pet.nine; S.pet.form = null; S.pet.xp = petNeed(8) + 1; afterLoad(); return { nine: S.pet.nine, due: aheadDue(), told: tellAhead() }; })()"))
        await b.close()
    R = RESULTS
    finish([
        ('set up', R['set up']['level'] == 8 and R['set up']['lean'] == 'tide'),
        ('heads-up at level 9', R['heads-up']['level'] == 9 and R['heads-up']['nine'] and 'Tidecaller' in R['heads-up']['text'] and 'a form the family does not have yet' in R['heads-up']['text'] and 'The form compass' in R['heads-up']['text']),
        ('heads-up only once', not R['heads-up again']['shown'] and not R['heads-up again']['due'] and not R['heads-up again']['again']),
        ('compass opened by tapping the stage', R['compass']['lean'] and R['compass']['notHad'] and R['compass']['ahead'] and R['compass']['catchUp']),
        ('six forms, leader first', len(R['compass']['rows']) == 6 and R['compass']['rows'][0].startswith('Tidecaller') and R['compass']['icons'] >= 6 and R['compass']['lead']),
        ('catch-up is exact', R['catch-up']['at'] == 'stone' and R['catch-up']['before'] != 'stone' and R['catch-up']['atV'] == 'stone' and R['catch-up']['beforeV'] != 'stone'),
        ('portals name their form', len(R['where to']['marks']) > 0 and R['where to']['right']),
        ('no marks before level 6', R['young'] == 0),
        ('mythic compass', R['mythic']['form'] == 'tide' and R['mythic']['became'] and R['mythic']['family']),
        ('once Mythic, marks only for forms it is learning (4.2.3)', all(t.startswith('Learning the ') and 'Tidecaller' not in t for t in R['mythic marks'])),
        ('Prismheart checklist', R['prism']['list'] and R['prism']['least'] and R['prism']['share'] and R['prism']['worlds'] and R['prism']['ticks'] == 0 and R['prism']['had']),
        ('journal button', R['journal']['compass'] and R['journal']['back'] and R['journal back']),
        ('How it works', R['help']),
        ('What\'s new', R['news']),
        ('older save', R['older save']['nine'] is False and R['older save']['due'] and R['older save']['told']),
        ('no errors', not errs),
    ])

asyncio.run(main())
