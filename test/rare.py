# Drives hidden littles in a phone-sized headless browser: which form an egg hatches under each condition, the hatching
# sheet, the little's name and look, the Littles book with its silhouettes and riddles, and an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 7070; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright

NONE = "{ mythic: null, night: false, rain: false, snow: false, wind: false, rainbow: false }"
# hatch one egg of a kind with the nest as given; the luck roll comes from the little's seed
HATCH = """([kind, now]) => {
  closeSheet(); rareNow = () => Object.assign({ mythic: null, night: false, rain: false, snow: false, wind: false, rainbow: false }, now);
  S.eggs = [{ hue: 40, seed: 1234, warm: 99, kinds: [kind] }]; rebuildHome(); hatch(0);
  const l = S.littles[S.littles.length - 1]; return { rare: l.rare || null, label: kindLabel(l), sheet: document.querySelector('#sheet').textContent, look: lookOf(l).deco || null };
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
        await ev("closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; scene = 'home'; setSceneUI(); rebuildHome()")
        # the rule itself, for every kind and condition
        rec('rules', await ev("""(() => { const N = %s, o = {};
          for (const k of Object.keys(KINDS)) o[k] = { none: rareFor(k, N, 0.5), luck: rareFor(k, N, 0.01), mythic: rareFor(k, Object.assign({}, N, { mythic: k }), 0.5), other: rareFor(k, Object.assign({}, N, { mythic: k === 'ember' ? 'tide' : 'ember' }), 0.5),
            night: rareFor(k, Object.assign({}, N, { night: true }), 0.5), rain: rareFor(k, Object.assign({}, N, { rain: true }), 0.5), snow: rareFor(k, Object.assign({}, N, { snow: true }), 0.5), wind: rareFor(k, Object.assign({}, N, { wind: true }), 0.5), rainbow: rareFor(k, Object.assign({}, N, { rainbow: true }), 0.5),
            both: rareFor(k, Object.assign({}, N, { night: true, mythic: k }), 0.5) };
          return o; })()""" % NONE))
        rec('book size', await ev("bookIds().length"))
        rec('odds', await ev("(() => { let n = 0; for (let s = 1; s <= 8000; s++) if (RNG((s * 11 + 5) % 2147483646 + 1).f() < SHIMMER_ODDS) n++; return n; })()"))
        await ev("S.j.book = {}; S.littles.forEach(bookSeen)")
        base = rec('book before', await ev("Object.keys(S.j.book).length"))
        # hatching: a plain one, then a Frost Cinderkit in snow, a Golden one under a Sunflare, a Moonlit Puddlefin at night
        rec('plain', await ev(HATCH, ['ember', {}]))
        rec('frost', await ev(HATCH, ['ember', {'snow': True}]))
        await page.screenshot(path=SHOTS + '/r1_hatch.png')
        rec('frost again', await ev(HATCH, ['ember', {'snow': True}]))
        rec('golden', await ev(HATCH, ['ember', {'mythic': 'ember', 'snow': True}]))
        rec('moonlit', await ev(HATCH, ['tide', {'night': True}]))
        await ev("closeSheet(); rebuildHome()"); await page.wait_for_timeout(400)
        await page.screenshot(path=SHOTS + '/r2_nest.png')
        # the Littles book in the journal
        await ev("openJournal()")
        rec('journal', await ev("(() => { const hs = [...document.querySelectorAll('#sheet h3')].map(h => h.textContent).filter(t => t.startsWith('The Littles book')); const t = document.querySelector('#sheet').textContent; return { head: hs[0], riddle: t.includes('Hatches where it is coldest') , frostRiddle: t.includes('Hatches where it is coldest, though it is born of fire'), seenName: t.includes('Frost Cinderkit'), cells: document.querySelectorAll('#sheet canvas[data-ic^=\"lbook:\"]').length, unk: document.querySelectorAll('#sheet .cell.unk canvas[data-ic^=\"lbook:\"]').length, n: Object.keys(S.j.book).length }; })()"))
        await ev("journalGo('littles'); [...document.querySelectorAll('#sheet h3')].find(h => h.textContent.startsWith('The Littles book')).scrollIntoView()"); await page.wait_for_timeout(200)
        await page.screenshot(path=SHOTS + '/r3_book.png')
        await ev("closeSheet()")
        # every form drawn, as the book would show it once seen
        await ev("S.j.book = Object.fromEntries(bookIds().map(i => [i, true])); openJournal('littles'); [...document.querySelectorAll('#sheet h3')].find(h => h.textContent.startsWith('The Littles book')).scrollIntoView()")
        await page.wait_for_timeout(200); await page.screenshot(path=SHOTS + '/r4_all.png')
        rec('all', await ev("[...document.querySelectorAll('#sheet h3')].find(h => h.textContent.startsWith('The Littles book')).textContent"))
        await ev("closeSheet()")
        # an older save: littles already hatched are in the book, with no rare form
        rec('older', await ev("(() => { delete S.j.book; S.littles.forEach(l => { if (l.rare === 'golden') delete l.rare; }); afterLoad(); return { n: Object.keys(S.j.book).length, ember: !!S.j.book['ember:'] }; })()"))
        # a little leaving on an adventure keeps its form in its pictures
        rec('away', await ev("awayLook({ id: 'x', name: 'Wave', kind: 'tide', seed: 55, rare: 'moonlit' }).deco"))
        await b.close()
    R = RESULTS; ru = R['rules']
    finish([
        ('nothing without a condition', all(v['none'] is None for v in ru.values())),
        ('shimmer by luck', all(v['luck'] == 'shimmer' for v in ru.values())),
        ('the matching Mythic', [ru[k]['mythic'] for k in ['ember', 'tide', 'stone', 'bloom', 'gale', 'glow']] == ['golden', 'crested', 'crystal', 'crowned', 'sky', 'star'] and all(v['other'] is None for v in ru.values())),
        ('weather and night', ru['ember']['snow'] == 'frost' and ru['ember']['night'] == 'coal' and ru['tide']['rain'] == 'rain' and ru['stone']['rain'] == 'mossy' and ru['bloom']['rainbow'] == 'rainbow' and ru['gale']['wind'] == 'gusty' and ru['glow']['night'] == 'midnight' and ru['ember']['wind'] is None),
        ('Mythic first', all(v['both'] == v['mythic'] for v in ru.values())),
        ('thirty in the book', R['book size'] == 30),
        ('about one in forty', 120 < R['odds'] < 280),
        ('plain hatch', R['plain']['rare'] is None and 'A rare one' not in R['plain']['sheet']),
        ('frost hatch', R['frost']['rare'] == 'frost' and R['frost']['label'].startswith('Frost Cinderkit') and 'new in the Littles book' in R['frost']['sheet'] and R['frost']['look'] == 'frost'),
        ('second is not new', R['frost again']['rare'] == 'frost' and 'new in the Littles book' not in R['frost again']['sheet'] and 'A rare one' in R['frost again']['sheet']),
        ('golden', R['golden']['rare'] == 'golden' and R['golden']['look'] == 'sun'),
        ('moonlit', R['moonlit']['rare'] == 'moonlit' and R['moonlit']['label'].startswith('Moonlit Puddlefin')),
        ('book in the journal', R['journal']['head'] and R['journal']['cells'] == 30 and R['journal']['seenName'] and not R['journal']['frostRiddle'] and R['journal']['unk'] == 30 - R['journal']['n'] and R['journal']['n'] >= base + 3),
        ('every form', R['all'] == 'The Littles book · 30 of 30'),
        ('older save', R['older']['ember'] and R['older']['n'] >= 3),
        ('away keeps its form', R['away'] == 'moon'),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
