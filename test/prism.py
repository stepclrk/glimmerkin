# Drives the Prismheart in a phone-sized headless browser: the seventh Mythic form, open only to a Glimmerkin hatched
# under the six-form crest that eats every berry evenly and visits every world type; the journal, hatching, the village.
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

# All six forms in the family and the crest earned a day ago; the Glimmerkin one bond level short of Mythic.
FAMILY = """(o) => {
  closeSheet(); S.quests = 80; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.pet.form = null; S.heir = null; S.reg.i = 0;
  const E = (name, seed, form) => ({ name, seed, xp: 99999, diet: {}, marks: [], form, tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 40 });
  S.elders = ELS.map((f, i) => E(['Ember', 'Wren', 'Pebble', 'Moss', 'Gust', 'Lumen'][i], 100 + i, f)); S.gen = 7;
  S.crest = o.crest ? { at: Date.now() - 864e5, by: 'Lumen', form: 'glow', told: true } : null;
  S.pet.born = Date.now() - (o.old ? 2 * 864e5 : 36e5); S.pet.xp = petNeed(9) - 2; S.pet.diet = {}; S.pet.ate = o.ate; S.pet.visits = o.visits;
  scene = 'home'; setSceneUI(); rebuildHome(); return { open: prismOpen(), balance: prismBalance(S.pet, formVisits()), lean: formNow(S.pet) };
}"""
EVEN = {'ember': 6, 'tide': 7, 'stone': 6, 'bloom': 8, 'gale': 6, 'glow': 7}
ALL = {'mossroot': 2, 'emberfall': 1, 'tidehollow': 3, 'cloudspire': 1, 'gloamglass': 2, 'stonesong': 1}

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
        grow = "(() => { closeSheet(); gainXp(10); return S.pet.form; })()"
        # the ones that do not become a Prismheart
        rec('no crest', [await ev(FAMILY, {'crest': False, 'ate': EVEN, 'visits': ALL}), await ev(grow)])
        rec('hatched before the crest', [await ev(FAMILY, {'crest': True, 'old': True, 'ate': EVEN, 'visits': ALL}), await ev(grow)])
        rec('uneven berries', [await ev(FAMILY, {'crest': True, 'ate': dict(EVEN, glow=20), 'visits': ALL}), await ev(grow)])
        rec('too few berries', [await ev(FAMILY, {'crest': True, 'ate': {k: 3 for k in EVEN}, 'visits': ALL}), await ev(grow)])
        rec('a world type missed', [await ev(FAMILY, {'crest': True, 'ate': EVEN, 'visits': dict(ALL, stonesong=0)}), await ev(grow)])
        # the journal before: the seventh cell, and how close it is
        rec('set up', await ev(FAMILY, {'crest': True, 'ate': EVEN, 'visits': ALL}))
        rec('journal before', await ev("(() => { openJournal(); const t = document.querySelector('#sheet').textContent; closeSheet(); return { prism: t.includes('can become the seventh form, a Prismheart'), now: t.includes('the least-eaten kind 6, the most 8, and 6 of 6 world types visited'), leaning: t.includes('leans towards the Prismheart') }; })()"))
        # becoming one
        rec('grown', await ev(grow))
        await page.wait_for_function("document.querySelector('#hud').textContent.includes('Prismheart')", timeout=5000)
        rec('looks', await ev("({ hud: document.querySelector('#hud').textContent.includes('Prismheart'), toast: ui.toast.textContent, form: home.look.form, crest: hasCrest(), six: sixHad() })"))
        await page.wait_for_timeout(2600)
        await page.screenshot(path=SHOTS + '/p1_prismheart.png')
        rec('journal after', await ev("(() => { openJournal(); const t = document.querySelector('#sheet').textContent; closeSheet(); return { became: t.includes('became a Prismheart'), family: t.includes('Forms in the family: 6 of 6') }; })()"))
        # hatching its child: the Prismheart becomes an elder, and the child is told it can become one too
        await ev("closeSheet(); S.reg.i = 6; S.heir = { seed: 77, warm: 100, at: Date.now() }; hatchHeir()")
        rec('hatched', await ev("({ elder: elder().form, text: document.querySelector('#sheet').textContent.includes('can become the seventh form, a Prismheart'), open: prismOpen(), crest: hasCrest() })"))
        await ev("closeSheet()"); await page.wait_for_timeout(300)
        await page.screenshot(path=SHOTS + '/p2_elder.png')
        # the village draws the Prismheart's cottage
        await ev("enterVillage()"); await page.wait_for_timeout(600)
        await page.screenshot(path=SHOTS + '/p3_village.png')
        await ev("leaveVillage()")
        await b.close()
    R = RESULTS
    finish([
        ('no crest: usual form', R['no crest'][0]['open'] is False and R['no crest'][1] != 'prism'),
        ('hatched before the crest: open to it too (4.2.4)', R['hatched before the crest'][0]['open'] is True and R['hatched before the crest'][1] == 'prism'),
        ('uneven: usual form', R['uneven berries'][1] == 'glow'),
        ('too few: usual form', R['too few berries'][1] != 'prism'),
        ('world type missed: usual form', R['a world type missed'][1] != 'prism'),
        ('open and balanced', R['set up']['open'] and R['set up']['balance']['ok'] and R['set up']['lean'] == 'prism'),
        ('journal before', all(R['journal before'].values())),
        ('becomes a Prismheart', R['grown'] == 'prism' and R['looks']['hud'] and 'Prismheart' in R['looks']['toast'] and R['looks']['form'] == 'prism'),
        ('crest unchanged', R['looks']['crest'] and R['looks']['six'] == 6),
        ('journal after', all(R['journal after'].values())),
        ('hatched', R['hatched']['elder'] == 'prism' and R['hatched']['text'] and R['hatched']['open'] and R['hatched']['crest']),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
