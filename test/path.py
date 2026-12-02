# Drives grown-up paths in a phone-sized headless browser: what a little has done decides its path as it grows up,
# a little with nothing counted follows its personality, the sheet before and after, what each path wears, an
# Adventurer's souvenirs, a Player's game pay, Homebodies' daily berries, and an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 9090; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
TOAST = "document.getElementById('toast').textContent"

# Three littles one experience short of growing up: one has done mostly quests, one mostly play, one mostly the garden.
SETUP = """() => {
  closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.offer = null; S.hbDay = localDay(); S.squab = { day: localDay(), a: '', b: '', ok: [], made: true };
  const did = [{ q: 60, p: 10, h: 5 }, { q: 20, p: 30, h: 5 }, { q: 10, p: 5, h: 25 }];
  S.littles = ['ember', 'tide', 'bloom'].map((k, i) => { const l = newLittle(k, RNG(700 + i)); l.name = ['Pip', 'Moss', 'Fern'][i]; l.xp = 89; l.did = did[i]; return l; });
  S.party = S.littles.map(l => l.id); S.pantry = { ember: 3, tide: 3, bloom: 3 }; scene = 'home'; setSceneUI(); rebuildHome(); stopSong(); home.songT = 999; save();
  return S.littles.map(l => l.id);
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
        ids = rec('setup', await ev(SETUP))
        # before growing up, the sheet says what it is leaning to
        await ev("openLittle('%s')" % ids[0])
        rec('before', await ev("document.querySelector('#sheet').textContent"))
        await ev("closeSheet()")
        # a berry each takes them over level 6; the treat counts towards Homebody, but not enough to change these
        toasts = []
        for i in ids:
            await ev("giveTreat('%s', 'ember')" % i); toasts.append(await ev(TOAST))
        rec('toasts', toasts)
        rec('paths', await ev("S.littles.map(l => [l.path, littleLevel(l.xp), l.did])"))
        await page.wait_for_timeout(400); await page.screenshot(path=SHOTS + '/g1_grown.png')
        await ev("openLittle('%s')" % ids[0])
        rec('after', await ev("document.querySelector('#sheet').textContent"))
        await page.screenshot(path=SHOTS + '/g2_sheet.png')
        await ev("closeSheet()")
        rec('looks', await ev("S.littles.map(l => lookOf(l).path)"))
        rec('fixed', await ev("(() => { const l = S.littles[0]; l.did.p = 9999; return pathOf(l); })()"))
        # with nothing counted, the personality decides
        rec('lean', await ev("(() => { const out = {}; for (let s = 1; s < 400; s++) { const l = { seed: s, xp: 99999 }; out[persona(l)] = decidePath(l); } return out; })()"))
        # an Adventurer back from a finished quest
        rec('adv', await ev("pathQuest({ lits: S.littles.map(l => ({ l })) })"))
        # a Player asked to play
        rec('play', await ev("[pathGame(S.littles[0]), pathGame(S.littles[1])]"))
        # a Homebody brings in a berry once a day
        await ev("S.hbDay = 0; S.pantry.bloom = 0"); await page.wait_for_function("S.hbDay === localDay()", timeout=4000)
        rec('home', await ev("({ bloom: S.pantry.bloom, toast: %s })" % TOAST))
        await ev("pathTick(); pathTick()")
        rec('home once', await ev("S.pantry.bloom"))
        # an older save: a grown-up little with no path and nothing counted gets one at load, from its personality
        rec('older', await ev("(() => { const l = newLittle('stone', RNG(42)); l.xp = 400; S.littles.push(l); save(); afterLoad(); return { path: pathOf(l), lean: PATH_LEAN[persona(l)] }; })()"))
        # the path goes with a little on an adventure
        rec('away', await ev("awayLook({ id: 'x', name: 'Wren', kind: 'gale', seed: 9, path: 'home' }).path"))
        await b.close()
    R = RESULTS
    finish([
        ('leaning before', 'Growing up' in R['before'] and 'so far mostly quests' in R['before']),
        ('grow-up lines', 'all grown up, as an Adventurer' in R['toasts'][0] and 'as a Player' in R['toasts'][1] and 'as a Homebody' in R['toasts'][2]),
        ('paths', [x[0] for x in R['paths']] == ['adv', 'play', 'home'] and all(x[1] >= 6 for x in R['paths'])),
        ('treats count', all(x[2]['h'] > 5 for x in R['paths'][:2])),
        ('sheet after', 'Grown up' in R['after'] and 'Adventurer.' in R['after'] and 'grown up, as an Adventurer' in R['after']),
        ('wears it', R['looks'] == ['adv', 'play', 'home']),
        ('fixed for good', R['fixed'] == 'adv'),
        ('personality leans', len(R['lean']) == 8 and R['lean']['bold'] == 'adv' and R['lean']['shy'] == 'home' and R['lean']['cheeky'] == 'play'),
        ('souvenir', R['adv']['dust'] == 2 and 'Pip brought home a souvenir: 2 stardust.' in R['adv']['lines']),
        ('player pay', R['play'] == [0, 3]),
        ('homebody berry', R['home']['bloom'] == 1 and 'Fern brought in' in R['home']['toast']),
        ('once a day', R['home once'] == 1),
        ('older save', R['older']['path'] == R['older']['lean']),
        ('away', R['away'] == 'home'),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
