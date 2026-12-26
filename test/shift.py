# Drives learning more Mythic forms in a phone-sized headless browser: counting since the last form, the "A new form"
# sheet, wearing a form, the compass and Where to? for a Mythic, the crest earned by learning, the Prismheart learnt
# later, an elder keeping its forms, and an older save.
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


# A first-generation Tidecaller, just Mythic, with no other forms in the family.
SETUP = """() => {
  closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 1; S.elders = []; S.crest = null; S.heir = null;
  S.pet.asleep = false; S.pet.rest = 100; S.pet.form = null; S.pet.forms = undefined; S.pet.nine = true; S.pet.xp = petNeed(9) - 1;
  S.pet.diet = { tide: 1.5 }; S.pet.ate = { tide: 9, stone: 3 }; S.j.biomes = { tidehollow: 3 };
  scene = 'home'; setSceneUI(); rebuildHome(); gainXp(3); closeSheet(); return { form: S.pet.form, forms: S.pet.forms.slice(), since: !!S.pet.since };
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
        rec('mythic', await ev(SETUP))
        # 12 berries without the visits are not enough; the third visit makes it ready
        await ev("(() => { S.pet.ate.stone += 12; S.j.biomes.stonesong = 2; })()")
        rec('not yet', await ev("({ ready: shiftReady(), p: shiftProgress('stone') })"))
        await ev("S.j.biomes.stonesong = 3")
        rec('ready', await ev("(() => { const f = shiftReady(); return f && f.el; })()"))
        # the sheet comes straight after a berry fed at the nest
        await ev("tellShift()")
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('A new form')", timeout=5000)
        rec('sheet', await ev("({ text: " + SHEET + ", forms: S.pet.forms.slice(), icon: !!document.querySelector('#sheet canvas[data-ic=\"form:stone\"]') })"))
        await page.screenshot(path=SHOTS + '/s1_new_form.png')
        await page.locator('#sheet [data-do="keep"]').click(); await page.wait_for_timeout(300)
        rec('kept', await ev("({ form: S.pet.form, hud: document.getElementById('stage-tag').textContent })"))
        # counting starts again for every form
        rec('reset', await ev("(() => { const a = shiftProgress('stone'), b = shiftProgress('gale'); return { ready: shiftReady(), gale: [b.b, b.v], known: S.pet.forms.includes('stone') }; })()"))
        # the compass: learnt forms to wear, and the forms still to learn
        await ev("openCompass()"); await page.wait_for_timeout(300)
        rec('compass', await ev("(() => { const t = " + SHEET + "; return { learnt: document.querySelectorAll('#sheet [data-do=\"wear\"]').length, next: t.includes('Learning next'), counts: t.includes('0 of 12 Cloudpuffs · 0 of 3 Cloudspire worlds') }; })()"))
        await page.screenshot(path=SHOTS + '/s2_compass.png')
        await page.locator('#sheet [data-do="wear"][data-el="stone"]').click(); await page.wait_for_timeout(400)
        rec('worn', await ev("({ form: S.pet.form, look: home.look.form, hud: document.getElementById('stage-tag').textContent, on: !!document.querySelector('#sheet .cell.on[data-el=\"stone\"]') })"))
        # Where to? for a Mythic
        await ev("closeSheet(); openQuestSheet()"); await page.wait_for_timeout(300)
        rec('where to', await ev("[...document.querySelectorAll('#sheet .fmark')].map(e => e.textContent)"))
        # two ready at once: the one the family lacks comes first
        await ev("""(() => { closeSheet(); S.elders = [{ name: 'Ember', seed: 1, xp: 99999, diet: {}, marks: [], form: 'gale', forms: ['gale'], tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 30 }]; S.gen = 2; S.pet.visits = Object.assign({}, S.j.biomes); S.pet.since = shiftMark();
          S.pet.ate.gale = (S.pet.ate.gale || 0) + 12; S.pet.ate.glow = (S.pet.ate.glow || 0) + 12; S.pet.visits.cloudspire = (S.pet.visits.cloudspire || 0) + 3; S.pet.visits.gloamglass = (S.pet.visits.gloamglass || 0) + 3; })()""")
        rec('order', await ev("shiftReady().el"))
        await ev("tellShift()"); await page.wait_for_timeout(200)
        await page.locator('#sheet [data-do="wear"]').click(); await page.wait_for_timeout(300)
        rec('worn new', await ev("({ form: S.pet.form, forms: S.pet.forms.slice() })"))
        # the crest, earned by learning the sixth form
        await ev("""(() => { closeSheet(); const E = (name, seed, form) => ({ name, seed, xp: 99999, diet: {}, marks: [], form, forms: [form], tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 30 });
          S.elders = [E('Ember', 1, 'ember'), E('Moss', 2, 'bloom')]; S.crest = null; S.pet.forms = ['tide', 'stone', 'glow']; S.pet.form = 'tide'; S.pet.since = shiftMark();
          S.pet.ate.gale += 12; S.pet.visits.cloudspire += 3; })()""")
        rec('six ready', await ev("({ six: sixHad(), ready: shiftReady().el })"))
        await ev("tellShift()"); await page.wait_for_timeout(200)
        rec('crest earned', await ev("({ crest: !!S.crest, by: S.crest && S.crest.by, told: S.crest && S.crest.told })"))
        await page.locator('#sheet [data-do="keep"]').click()
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('The whole family')", timeout=5000)
        rec('crest moment', await ev(SHEET + ".includes('The whole family')"))
        # the Prismheart, learnt later by one hatched under the crest that missed a world type before level 10
        await ev("""(() => { closeSheet(); S.crest = { at: Date.now() - 864e5, by: 'Ember', form: 'gale', told: true }; S.pet.born = Date.now(); S.pet.forms = ['tide']; S.pet.form = 'tide'; S.pet.since = shiftMark();
          S.pet.ate = { ember: 6, tide: 7, stone: 6, bloom: 6, gale: 6, glow: 6 }; S.pet.visits = { mossroot: 1, emberfall: 1, tidehollow: 3, cloudspire: 1, gloamglass: 1 }; })()""")
        rec('prism missing', await ev("({ open: prismOpen(), p: shiftProgress('prism').ok, ready: shiftReady() })"))
        await ev("S.pet.visits.stonesong = 1")
        rec('prism ready', await ev("shiftReady().el"))
        # hatching: the elder keeps every form it learnt
        await ev("closeSheet(); S.pet.forms = ['tide', 'stone']; S.pet.form = 'stone'; S.reg.i = 6; S.heir = { seed: 77, warm: 100, at: Date.now() }; hatchHeir(); closeSheet()")
        rec('elder', await ev("(() => { const e = S.elders[S.elders.length - 1]; return { form: e.form, forms: e.forms, fam: [...familyForms()].sort() }; })()"))
        # an older save: a Mythic with no forms list, and elders without one
        rec('older save', await ev("""(() => { S.pet.xp = petNeed(9) + 5; S.pet.form = 'glow'; delete S.pet.forms; delete S.pet.since; S.elders.forEach(e => delete e.forms); afterLoad();
          return { forms: S.pet.forms, since: !!S.pet.since, elders: S.elders.every(e => e.forms && e.forms[0] === e.form) }; })()"""))
        rec('news', await ev("NEWS.some(n => n.v === 94)"))
        await b.close()
    R = RESULTS
    finish([
        ('first form at level 10', R['mythic']['form'] == 'tide' and R['mythic']['forms'] == ['tide'] and R['mythic']['since']),
        ('berries alone are not enough', R['not yet']['ready'] is None and R['not yet']['p']['b'] == 12 and R['not yet']['p']['v'] == 2),
        ('ready with berries and visits', R['ready'] == 'stone'),
        ('the new form sheet', 'has learnt the Cairnheart' in R['sheet']['text'] and 'new to the family' in R['sheet']['text'] and R['sheet']['forms'] == ['tide', 'stone'] and R['sheet']['icon']),
        ('keep the worn form', R['kept']['form'] == 'tide' and 'Tidecaller' in R['kept']['hud']),
        ('counting starts again', R['reset']['ready'] is None and R['reset']['gale'] == [0, 0] and R['reset']['known']),
        ('compass for a Mythic', R['compass']['learnt'] == 2 and R['compass']['next'] and R['compass']['counts']),
        ('wearing from the compass', R['worn']['form'] == 'stone' and R['worn']['look'] == 'stone' and 'Cairnheart' in R['worn']['hud'] and R['worn']['on']),
        ('Where to? while learning', len(R['where to']) > 0 and all(t.startswith('Learning the ') and t.endswith(' of 3 visits') for t in R['where to']) and not any('Tidecaller' in t or 'Cairnheart' in t for t in R['where to'])),
        ('the family\'s missing form first', R['order'] == 'glow' and R['worn new']['form'] == 'glow'),
        ('crest by learning', R['six ready']['six'] == 5 and R['six ready']['ready'] == 'gale' and R['crest earned']['crest'] and R['crest moment']),
        ('Prismheart learnt later', R['prism missing']['open'] and not R['prism missing']['p'] and R['prism ready'] == 'prism'),
        ('the elder keeps its forms', R['elder']['form'] == 'stone' and R['elder']['forms'] == ['tide', 'stone'] and 'tide' in R['elder']['fam']),
        ('older save', R['older save']['forms'] == ['glow'] and R['older save']['since'] and R['older save']['elders']),
        ('What\'s new', R['news']),
        ('no errors', not errs),
    ])

asyncio.run(main())
