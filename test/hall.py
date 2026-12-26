# Drives the rewards for forms and the hall of forms in a phone-sized headless browser: stardust for a form new to the
# family, the bunting over the nest, the hall on the sleeping nook wall and its sheet, the crest gem and the circle
# sash, and an older save.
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


SETUP = """() => {
  closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.rooms = { at: localDay(), seen: { store: true, nook: true } }; S.circles = []; S.formAt = {};
  const E = (name, seed, forms) => ({ name, seed, xp: 99999, diet: { [forms[0]]: 2 }, marks: [], form: forms[0], forms, tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 30 });
  S.elders = [E('Ember', 1, ['ember', 'bloom'])]; S.gen = 2; S.crest = null; S.heir = null;
  S.pet.asleep = false; S.pet.rest = 100; S.pet.nine = true; S.pet.form = null; S.pet.forms = undefined; S.pet.xp = petNeed(9) - 1; S.pet.diet = { tide: 2 }; S.pet.ate = { tide: 9 }; S.pet.visits = { tidehollow: 3 };
  scene = 'home'; setSceneUI(); rebuildHome(); updateHud(); window.__dust = S.dust; return true;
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
        await ev(SETUP)
        # becoming a Mythic in a form new to the family: 40 stardust, said in the toast, and its date kept
        await ev("gainXp(5)"); await page.wait_for_timeout(300)
        rec('mythic', await ev("({ form: S.pet.form, dust: S.dust - window.__dust, toast: ui.toast.textContent, at: !!(S.formAt.tide && S.formAt.tide.by === S.pet.name) })"))
        # a form the family already had gives nothing
        await ev("closeSheet(); window.__dust = S.dust; S.pet.ate.bloom = 12; S.pet.visits.mossroot = 3; tellShift()"); await page.wait_for_timeout(200)
        rec('old form', await ev("({ dust: S.dust - window.__dust, pennant: !!document.querySelector('#sheet canvas[data-ic^=\"pennant:\"]'), text: " + SHEET + ".includes('The family has had it before') })"))
        # a new one learnt: the pennant card and 40 stardust
        await ev("closeSheet(); window.__dust = S.dust; S.pet.ate.stone = (S.pet.ate.stone || 0) + 12; S.pet.visits.stonesong = 3; tellShift()"); await page.wait_for_timeout(200)
        rec('new form', await ev("({ dust: S.dust - window.__dust, pennant: !!document.querySelector('#sheet canvas[data-ic=\"pennant:stone\"]'), text: " + SHEET + ".includes('A pennant for the nest, and 40 stardust') })"))
        await page.screenshot(path=SHOTS + '/h1_new_form.png')
        # the bunting over the nest
        await ev("closeSheet()"); await page.wait_for_timeout(600)
        rec('bunting', await ev("(() => { const had = CIRCLE_ONE.filter(f => familyForms().has(f)); return had; })()"))
        await page.screenshot(path=SHOTS + '/h2_bunting.png')
        # the hall on the nook's wall, and its sheet
        await ev("roomGo(1)"); await page.wait_for_timeout(1300)
        hh = await ev("home.hallHit")
        rec('wall', hh)
        await page.screenshot(path=SHOTS + '/h3_hall_wall.png')
        await page.touchscreen.tap(hh['x'] + hh['w'] / 2, hh['y'] + hh['h'] / 2)
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('The hall of forms')", timeout=5000)
        rec('hall', await ev("(() => { const t = " + SHEET + "; return { count: t.includes('Circle one · 4 of 10'), frames: document.querySelectorAll('#sheet .cell.hall').length, unk: document.querySelectorAll('#sheet .cell.hall.unk').length, ember: t.includes('Ember'), dated: /Tidecaller[^·]*· \\d+ \\w+/.test(t), hint: t.includes('Learnt with 4 quests finished at night'), elderIcon: !!document.querySelector('#sheet canvas[data-ic=\"elderform:0:bloom\"]') }; })()"))
        await page.screenshot(path=SHOTS + '/h4_hall.png')
        # from the compass, and back
        await ev("closeSheet(); roomGo(0, true); openCompass()"); await page.wait_for_timeout(200)
        await page.locator('#sheet [data-do="hall"]').click(); await page.wait_for_timeout(200)
        rec('from compass', await ev("({ hall: " + SHEET + ".includes('The hall of forms'), back: " + SHEET + ".includes('Back to the compass') })"))
        await page.locator('#sheet [data-do="ok"]').click(); await page.wait_for_timeout(200)
        rec('back', await ev(SHEET + ".includes('Mythic forms · circle one')"))
        # circle one complete: the sash and the crest's gem
        await ev("""(() => { closeSheet(); S.elders[0].forms = ['ember', 'bloom', 'gale', 'glow', 'prism', 'moon', 'storm']; S.crest = { at: Date.now() - 864e5, by: 'Ember', form: 'glow', told: true }; S.circles = [];
          S.pet.since = shiftMark(); S.j.qFriends += 5; window.__dust = S.dust; tellShift(); })()""")
        await page.locator('#sheet [data-do="keep"]').click()
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Circle one is complete')", timeout=5000)
        rec('circle', await ev("({ sash: S.wardrobe.includes('sash'), dust: S.dust - window.__dust, text: " + SHEET + ".includes('the circle sash') })"))
        await ev("closeSheet(); S.pet.wear = { neck: 'sash' }; home.look = petLook(S.pet); updateHud()"); await page.wait_for_timeout(700)
        await page.screenshot(path=SHOTS + '/h5_sash.png')
        rec('wear', await ev("({ name: WEAR.sash.name, where: wearWhere('sash') })"))
        # the crest's sheet has a way to the hall
        await ev("openCrest(false)"); await page.wait_for_timeout(200)
        await page.locator('#sheet [data-do="hall"]').click(); await page.wait_for_timeout(200)
        rec('from crest', await ev("({ hall: " + SHEET + ".includes('The hall of forms'), back: " + SHEET + ".includes('Back to the crest') })"))
        # an older save
        rec('older save', await ev("(() => { closeSheet(); delete S.formAt; afterLoad(); return typeof S.formAt === 'object'; })()"))
        rec('news', await ev("NEWS.some(n => n.v === 96)"))
        await b.close()
    R = RESULTS
    finish([
        ('stardust for a new first form', R['mythic']['form'] == 'tide' and R['mythic']['dust'] == 40 and 'New to the family: 40 stardust' in R['mythic']['toast'] and R['mythic']['at']),
        ('nothing for a form the family had', R['old form']['dust'] == 0 and not R['old form']['pennant'] and R['old form']['text']),
        ('stardust and a pennant for a new learnt form', R['new form']['dust'] == 40 and R['new form']['pennant'] and R['new form']['text']),
        ('bunting counts the family\'s forms', R['bunting'] == ['ember', 'tide', 'stone', 'bloom']),
        ('the hall on the nook wall', R['wall'] is not None and R['wall']['w'] > 200),
        ('the hall sheet', R['hall']['count'] and R['hall']['frames'] == 10 and R['hall']['unk'] == 6 and R['hall']['ember'] and R['hall']['dated'] and R['hall']['hint'] and R['hall']['elderIcon']),
        ('from the compass and back', R['from compass']['hall'] and R['from compass']['back'] and R['back']),
        ('circle one: sash and gift', R['circle']['sash'] and R['circle']['dust'] == 340 and R['circle']['text']),
        ('the sash in the wardrobe', R['wear']['name'] == 'Circle sash' and 'circle one' in R['wear']['where']),
        ('from the crest', R['from crest']['hall'] and R['from crest']['back']),
        ('older save', R['older save']),
        ('What\'s new', R['news']),
        ('no errors', not errs),
    ])

asyncio.run(main())
