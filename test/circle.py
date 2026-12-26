# Drives circle one in a phone-sized headless browser: the three forms that are only learnt (Moonwhisker, Stormmane,
# Hearthkeeper), counting their quests, the compass, the Prismheart open to every Glimmerkin under the crest, and the
# moment the family has all ten.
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
  closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 1; S.elders = []; S.crest = null; S.circles = []; S.heir = null;
  S.pet.asleep = false; S.pet.rest = 100; S.pet.nine = true; S.pet.xp = petNeed(9) + 5; S.pet.form = 'tide'; S.pet.forms = ['tide']; S.pet.since = shiftMark();
  scene = 'home'; setSceneUI(); rebuildHome(); updateHud(); return { forms: Object.keys(FORMS).length, circle: CIRCLE_ONE.length };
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
        rec('set up', await ev(SETUP))
        # a successful quest counts towards the three: weather and friends here, night only by the clock
        rec('counting', await ev("""(() => { const a = S.littles[0], b = S.littles[1]; S.friends[pairKey(a.id, b.id)] = FRIENDS_AT; const j0 = { n: S.j.qNight, w: S.j.qWeather, f: S.j.qFriends };
          formQuest({ world: { weather: 'rain' }, lits: [{ l: a }, { l: b }] }); formQuest({ world: {}, lits: [{ l: a }] });
          return { night: S.j.qNight - j0.n, weather: S.j.qWeather - j0.w, friends: S.j.qFriends - j0.f, isNight: !!NIGHT_HOURS(new Date().getHours()) }; })()"""))
        # the compass lists them with their counts
        await ev("S.quests = 10; S.pet.since = shiftMark(); openCompass()"); await page.wait_for_timeout(300)
        rec('compass', await ev("(() => { const t = " + SHEET + "; return { head: t.includes('Mythic forms · circle one'), of10: t.includes('of the 10 forms in circle one'), moon: t.includes('0 of 4 quests finished at night'), storm: t.includes('0 of 4 quests finished in weather. Weather comes after fourteen quests'), hearth: t.includes('0 of 5 quests finished with friends in the party'), icons: ['moon', 'storm', 'hearth'].every(f => document.querySelector('#sheet canvas[data-ic=\"form:' + f + '\"]')) }; })()"))
        await page.screenshot(path=SHOTS + '/o1_compass.png')
        # four night quests teach the Moonwhisker
        await ev("closeSheet(); S.quests = 40; S.j.qNight += 3")
        rec('three nights', await ev("shiftReady()"))
        await ev("S.j.qNight += 1")
        rec('four nights', await ev("shiftReady().el"))
        await ev("tellShift()"); await page.wait_for_timeout(200)
        rec('moon sheet', await ev(SHEET + ".includes('has learnt the Moonwhisker, with a silver coat')"))
        await page.locator('#sheet [data-do="wear"]').click(); await page.wait_for_timeout(800)
        rec('moon worn', await ev("({ form: S.pet.form, look: home.look.form, sat: home.look.sat, hud: document.getElementById('stage-tag').textContent })"))
        await page.screenshot(path=SHOTS + '/o2_moonwhisker.png')
        for f in ['storm', 'hearth']:
            await ev("(f) => { S.pet.forms.push(f); wearForm(f); }", f); await page.wait_for_timeout(700)
            await page.screenshot(path=SHOTS + '/o3_' + f + '.png')
        rec('worn others', await ev("S.pet.form"))
        # before Mythic: the four learnt later
        await ev("(() => { S.pet.form = null; S.pet.forms = undefined; S.pet.xp = petNeed(8) + 1; openCompass(); })()"); await page.wait_for_timeout(200)
        rec('later', await ev("(() => { const t = " + SHEET + "; return { later: t.includes('Learnt later'), cells: [...document.querySelectorAll('#sheet .cell.unk span')].map(e => e.textContent) }; })()"))
        # the Prismheart is open to a Glimmerkin hatched long before the crest
        rec('prism open', await ev("(() => { S.crest = { at: Date.now(), by: 'X', form: 'glow', told: true }; S.pet.born = Date.now() - 9e9; return prismOpen(); })()"))
        # the tenth form: circle one complete
        await ev("""(() => { closeSheet(); const E = (name, seed, forms) => ({ name, seed, xp: 99999, diet: {}, marks: [], form: forms[0], forms, tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 30 });
          S.elders = [E('Ember', 1, ['ember', 'bloom', 'gale']), E('Moss', 2, ['stone', 'glow', 'prism', 'moon'])]; S.gen = 3; S.crest = { at: Date.now() - 864e5, by: 'Moss', form: 'glow', told: true }; S.circles = [];
          S.pet.xp = petNeed(9) + 5; S.pet.form = 'tide'; S.pet.forms = ['tide', 'storm']; S.pet.visits = {}; S.pet.since = shiftMark(); S.j.qFriends += 5; window.__dust = S.dust; })()""")
        rec('nine', await ev("({ had: circleHad(), ready: shiftReady().el })"))
        await ev("tellShift()"); await page.wait_for_timeout(200)
        rec('circle saved', await ev("({ circles: S.circles.length, by: S.circles[0] && S.circles[0].by, form: S.circles[0] && S.circles[0].form, dust: S.dust - window.__dust })"))
        await page.locator('#sheet [data-do="keep"]').click()
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Circle one is complete')", timeout=5000)
        rec('circle moment', await ev("({ text: " + SHEET + ", cells: document.querySelectorAll('#sheet .cell').length, told: S.circles[0].told })"))
        await page.screenshot(path=SHOTS + '/o4_circle_one.png')
        await ev("closeSheet()")
        rec('once', await ev("({ again: checkCircle(), tell: tellCircle() })"))
        # an older save
        rec('older save', await ev("(() => { delete S.circles; delete S.j.qNight; delete S.j.qWeather; delete S.j.qFriends; delete S.pet.since.q; afterLoad(); return { circles: Array.isArray(S.circles), counts: [S.j.qNight, S.j.qWeather, S.j.qFriends].every(n => typeof n === 'number'), q: !!S.pet.since.q }; })()"))
        rec('news', await ev("NEWS.some(n => n.v === 95)"))
        await b.close()
    R = RESULTS
    c = R['counting']
    finish([
        ('ten forms, circle one', R['set up']['forms'] == 10 and R['set up']['circle'] == 10),
        ('a quest counts weather and friends', c['weather'] == 1 and c['friends'] == 1 and c['night'] == (2 if c['isNight'] else 0)),
        ('compass for circle one', all(R['compass'].values())),
        ('Moonwhisker after four night quests', R['three nights'] is None and R['four nights'] == 'moon' and R['moon sheet']),
        ('Moonwhisker worn', R['moon worn']['form'] == 'moon' and R['moon worn']['look'] == 'moon' and R['moon worn']['sat'] == 16 and 'Moonwhisker' in R['moon worn']['hud']),
        ('Stormmane and Hearthkeeper drawn', R['worn others'] == 'hearth'),
        ('learnt later, before Mythic', R['later']['later'] and R['later']['cells'] == ['Prismheart', 'Moonwhisker', 'Stormmane', 'Hearthkeeper']),
        ('Prismheart open to every Glimmerkin under the crest', R['prism open'] is True),
        ('the tenth form', R['nine']['had'] == 9 and R['nine']['ready'] == 'hearth'),
        ('circle one saved, with its gift and 40 for the new form', R['circle saved']['circles'] == 1 and R['circle saved']['form'] == 'hearth' and R['circle saved']['dust'] == 340),
        ('circle one moment', 'Circle one is complete' in R['circle moment']['text'] and R['circle moment']['cells'] == 10 and R['circle moment']['told']),
        ('only once', not R['once']['again'] and not R['once']['tell']),
        ('older save', all(R['older save'].values())),
        ('What\'s new', R['news']),
        ('no errors', not errs),
    ])

asyncio.run(main())
