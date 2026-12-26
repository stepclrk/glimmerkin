# Drives form perks in a phone-sized headless browser: what each form gives while worn, listed in the compass and on
# the new form sheet, the gift at the end of a real quest in its world type, nothing elsewhere or on a failed quest,
# and the gifts of the quest forms and of a later circle's forms.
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
  closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 1; S.elders = []; S.heir = null; S.circles = []; S.crest = null;
  S.pet.asleep = false; S.pet.rest = 100; S.pet.nine = true; S.pet.xp = petNeed(9) + 5; S.pet.form = 'ember'; S.pet.forms = ['ember', 'moon', 'gale']; S.pet.since = shiftMark();
  S.party = S.littles.slice(0, 2).map(l => l.id); scene = 'home'; setSceneUI(); rebuildHome(); updateHud(); return true;
}"""
SHEET = "document.querySelector('#sheet').hidden ? '' : document.querySelector('#sheet').textContent"
# one real quest in a world of the given type, finished (or not) at once
QUEST = """([biome, ok]) => { closeSheet(); S.pet.rest = 100; S.pet.belly = 30; const P = { seed: 777, biome, size: 'nook', name: 'Test Hollow' };
  const p0 = Object.assign({}, S.pantry); startQuest(P); Q.full = false; Q.loot.berries = {}; Q.loot.shards = Q.world.need; Q.loot.dust = 0; finishQuest(ok);
  const t = """ + SHEET + """; return { text: t, ember: (S.pantry.ember || 0) - (p0.ember || 0), gale: (S.pantry.gale || 0) - (p0.gale || 0) }; }"""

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
        # the compass lists what each learnt form gives, the worn one marked
        await ev("openCompass()"); await page.wait_for_timeout(300)
        rec('compass', await ev("({ head: " + SHEET + ".includes('What each gives'), rows: [...document.querySelectorAll('#sheet ul.perks li')].map(e => e.textContent), on: (document.querySelector('#sheet ul.perks li.on') || {}).textContent })"))
        await page.screenshot(path=SHOTS + '/k1_compass_perks.png')
        await ev("closeSheet()")
        # a real quest in an Ember world brings two more Emberberries, said on the results
        ember = (await ev("BIOMES.find(b => b.el === 'ember').id"))
        other = (await ev("BIOMES.find(b => b.el === 'tide').id"))
        rec('ember world', await ev(QUEST, [ember, True]))
        await page.screenshot(path=SHOTS + '/k2_quest_gift.png')
        rec('other world', await ev(QUEST, [other, True]))
        rec('failed', await ev(QUEST, [ember, False]))
        # each kind of gift, from synthetic quest ends
        rec('kinds', await ev("""(() => { const W = el => ({ B: BIOMES.find(b => b.el === el), world: {}, lits: [] }), out = {};
          S.pet.form = 'gale'; out.gale = formPerk(W('gale')); out.galeElse = formPerk(W('ember'));
          S.pet.form = 'prism'; out.prism = formPerk(W('stone'));
          S.pet.form = 'storm'; out.storm = formPerk(Object.assign(W('tide'), { world: { weather: 'rain' } })); out.stormDry = formPerk(W('tide'));
          const a = S.littles[0], b = S.littles[1]; S.friends[pairKey(a.id, b.id)] = FRIENDS_AT;
          S.pet.form = 'hearth'; out.hearth = formPerk(Object.assign(W('tide'), { lits: [{ l: a }, { l: b }] }));
          S.pet.form = 'moon'; out.moon = formPerk(W('tide')); out.night = !!NIGHT_HOURS(new Date().getHours());
          S.circles = [{ at: 1, by: 'X', form: 'hearth', told: true }]; const ids = circlesOpen()[1].forms;
          out.gen = ids.map(id => { S.pet.form = id; return { id, text: perkText(id), first: FORMS[id].how[0].k }; });
          S.circles = []; S.pet.form = 'ember'; return out; })()"""))
        # the new form sheet says what it gives
        await ev("(() => { closeSheet(); S.pet.forms = ['ember']; S.pet.since = shiftMark(); S.j.qNight += 4; S.pet.form = 'ember'; tellShift(); })()"); await page.wait_for_timeout(200)
        rec('new form sheet', await ev(SHEET + ".includes('Worn, it gives 6 more stardust for every quest finished at night')"))
        rec('news', await ev("NEWS.some(n => n.v === 98)"))
        await b.close()
    R = RESULTS
    k, g = R['kinds'], R['kinds']['gen']
    finish([
        ('compass lists the gifts', R['compass']['head'] and len(R['compass']['rows']) == 3 and R['compass']['on'] == 'Sunflare: 2 more Emberberries after every Emberfall world.'),
        ('Ember world: two Emberberries, said', R['ember world']['ember'] == 2 and "Sunflare's gift: 2 more Emberberries from the Emberfall world." in R['ember world']['text']),
        ('other world: nothing', R['other world']['ember'] == 0 and "Sunflare's gift" not in R['other world']['text']),
        ('failed quest: nothing', R['failed']['ember'] == 0 and "Sunflare's gift" not in R['failed']['text']),
        ('Skydancer in its world only', k['gale']['el'] == 'gale' and k['gale']['n'] == 2 and k['galeElse'] is None),
        ('Prismheart: one of the world\'s berries', k['prism']['el'] == 'stone' and k['prism']['n'] == 1),
        ('Stormmane in weather only', k['storm']['dust'] == 6 and k['stormDry'] is None),
        ('Hearthkeeper with friends', k['hearth']['dust'] == 6),
        ('Moonwhisker by night', (k['moon'] is not None and k['moon']['dust'] == 6) if k['night'] else k['moon'] is None),
        ('later forms each give something', len(g) == 10 and all(x['text'] for x in g) and all(('stardust for every quest finished.' in x['text']) == (x['first'] in ('trials', 'games')) for x in g)),
        ('new form sheet', R['new form sheet']),
        ('What\'s new', R['news']),
        ('no errors', not errs),
    ])

asyncio.run(main())
