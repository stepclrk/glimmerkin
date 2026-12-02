# Drives personalities in a phone-sized headless browser: every little has one, a tap says something in its voice, its
# sheet and the hatching sheet say who it is, a line on coming home, a squabble at the nest, making up by stroking
# both, and a reload in the middle of a squabble.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 6060; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
TOAST = "document.getElementById('toast').textContent"

# Three littles at the nest: a bossy one, a cheeky one (they clash) and a soft one. Seeds are searched for each.
SETUP = """() => {
  closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.offer = null; S.squab = null;
  const want = ['bossy', 'cheeky', 'soft'], ls = [];
  want.forEach((p, i) => { let s = 1000 + i * 5000; while (persona({ seed: s }) !== p) s++; const l = newLittle(['ember', 'tide', 'bloom'][i], RNG(s), null); l.seed = s; l.name = ['Pip', 'Moss', 'Fern'][i]; ls.push(l); });
  S.littles = ls; S.party = ls.map(l => l.id); S.friends = {}; scene = 'home'; setSceneUI(); rebuildHome(); save();
  return { ids: ls.map(l => l.id), personas: ls.map(persona) };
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
        rec('spread', await ev("(() => { const n = {}; for (let s = 1; s <= 4000; s++) { const p = persona({ seed: s }); n[p] = (n[p] || 0) + 1; } return n; })()"))
        rec('worlds', await ev("(() => { const n = {}; for (let s = 1; s <= 3000; s++) { const w = favWorld({ seed: s }); n[w] = (n[w] || 0) + 1; } return Object.keys(n).length; })()"))
        st = rec('setup', await ev(SETUP))
        await page.wait_for_timeout(500)
        # one tap on a little: its name, its personality and something it says
        pos = await ev("(() => { const f = litOf('%s'); return { x: f.x, y: f.y - home.baseS * 0.15 }; })()" % st['ids'][0])
        await page.mouse.click(pos['x'], pos['y']); await page.wait_for_timeout(600)
        rec('tap', await ev(TOAST))
        # its sheet
        await ev("openLittle('%s')" % st['ids'][0])
        rec('sheet', await ev("document.querySelector('#sheet').textContent"))
        await page.screenshot(path=SHOTS + '/pe1_sheet.png')
        await ev("closeSheet()")
        # coming home: a line from the party, or from a little back in its favourite world
        rec('home line', await ev("personaAfter(S.party, 'mossroot')"))
        fav = await ev("favWorld(petById('%s'))" % st['ids'][1])
        rec('fav line', await ev("personaAfter(['%s'], '%s')" % (st['ids'][1], fav)))
        # a squabble: started by the nest's own clock once it has been left be, or forced here when today is not a squabble day
        await ev("home.idleAt = -999; home.squabT = 0")
        day = await ev("squabDay()")
        if day:
            await page.wait_for_function("!!S.squab", timeout=40000)
        else:
            await ev("startSquabble(true)")
        sq = rec('squab', await ev("({ s: S.squab, a: huffy(S.squab.a), b: huffy(S.squab.b), toast: %s })" % TOAST))
        await page.wait_for_timeout(300); await page.screenshot(path=SHOTS + '/pe2_squabble.png')
        rec('no second', await ev("startSquabble()"))
        # a reload keeps it
        await page.reload(); await page.wait_for_timeout(900)
        await ev("closeSheet(); scene = 'home'; setSceneUI(); rebuildHome()")
        rec('reload', await ev("({ a: huffy(S.squab.a), b: huffy(S.squab.b) })"))
        xp0 = await ev("[petById(S.squab.a).xp || 0, petById(S.squab.b).xp || 0]")
        # stroke the first: it feels better; stroke the second: they make up
        await ev("strokeLittle(S.squab.a)")
        rec('one', await ev("({ a: huffy(S.squab.a), b: huffy(S.squab.b), toast: %s })" % TOAST))
        await ev("strokeLittle(S.squab.b)")
        rec('made up', await ev("({ made: S.squab.made, a: huffy(S.squab.a), b: huffy(S.squab.b), xp: [petById(S.squab.a).xp || 0, petById(S.squab.b).xp || 0], friends: S.friends[pairKey(S.squab.a, S.squab.b)], j: S.j.madeUp, toast: %s })" % TOAST))
        rec('after', await ev("startSquabble()"))
        # a hatching sheet says what the new little is like
        await ev("S.eggs = [{ hue: 40, seed: 77, warm: 99 }]; rebuildHome(); hatch(0)")
        rec('hatch', await ev("document.querySelector('#sheet').textContent"))
        await ev("closeSheet()")
        await b.close()
    R = RESULTS
    names = ['Bold', 'Shy', 'Peckish', 'Dreamy', 'Bossy', 'Cheeky', 'Tidy', 'Soft']
    finish([
        ('all eight personalities', len(R['spread']) == 8 and min(R['spread'].values()) > 300),
        ('every world a favourite', R['worlds'] == 6),
        ('setup', R['setup']['personas'] == ['bossy', 'cheeky', 'soft']),
        ('tap says something', R['tap'].startswith('Pip, a bossy Cinderkit: "') and 'Tap twice for a trick.' in R['tap']),
        ('sheet', 'Personality' in R['sheet'] and 'Bossy.' in R['sheet'] and 'best of all worlds' in R['sheet'] and 'Squabbles with' in R['sheet']),
        ('home line', len(R['home line']) == 1 and len(R['home line'][0]) > 10),
        ('favourite world line', 'favourite world of all' in R['fav line'][0] and 'Moss' in R['fav line'][0]),
        ('squabble', sorted([R['squab']['s']['a'], R['squab']['s']['b']]) == sorted(R['setup']['ids'][:2]) and R['squab']['a'] and R['squab']['b'] and 'squabbling over' in R['squab']['toast']),
        ('once a day', R['no second'] is False and R['after'] is False),
        ('kept after a reload', R['reload'] == {'a': True, 'b': True}),
        ('one stroked', R['one']['a'] is False and R['one']['b'] is True and 'feels better' in R['one']['toast']),
        ('made up', R['made up']['made'] and not R['made up']['a'] and not R['made up']['b'] and R['made up']['xp'] == [xp0[0] + 2, xp0[1] + 2] and R['made up']['friends'] == 1 and R['made up']['j'] == 1 and 'made up' in R['made up']['toast']),
        ('hatching sheet', any((' is ' + n.lower() + ':') in R['hatch'] for n in names)),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
