# The sticker book (spec section 4.4.34) in a phone-sized headless browser: what is already done counts the first time
# the journal opens; the contents row says how many are new; the page shows them, greys the rest with how to earn them
# and keeps hidden ones hidden; ten stickers fill a page, collected once for stardust; nothing is earned while the journal
# stays shut; hosted-only stickers left out of a file page; an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4434; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
ROW = "() => [...ui.sheet.querySelectorAll('.irow')].find(r => r.dataset.p === 'stickers').textContent"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'ERR_NAME' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("() => { closeSheet(); S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; }")
        rec('fresh', await ev("() => ({ n: STICKERS.length, got: Object.keys(S.stickers).length, hosted: STICKERS.some(s => s[5] && s[5].hosted) })"))
        # things already done, then a while with the journal shut: nothing earned yet
        await ev("""() => { S.quests = 12; S.j.wishes = 3; S.j.catchBest = 11; S.j.biomes = Object.fromEntries(BIOMES.map(b => [b.id, 1])); S.j.flowers = 2; S.j.dives = 1; window.__d0 = S.dust; }""")
        await page.wait_for_timeout(1500)
        rec('shut', await ev("() => Object.keys(S.stickers).length"))
        rec('open', await ev("() => { openJournal(); return { row: (" + ROW + ")(), got: Object.keys(S.stickers).sort() }; }"))
        await page.click('[data-do="jgo"][data-p="stickers"]')
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(SHOTS, 'stickers-1.png'))
        rec('page', await ev("""() => { const pg = ui.sheet.querySelector('.jpage[data-page="stickers"]'), cells = [...pg.querySelectorAll('.cell')];
          return { t: pg.textContent, on: pg.querySelectorAll('.cell.on').length, fresh: pg.querySelectorAll('.cell.new').length, cells: cells.length, hiddenShown: pg.textContent.includes('Splash'), pay: !!pg.querySelector('[data-do="stkpay"]') }; }"""))
        rec('again', await ev("() => { closeSheet(); openJournal(); return (" + ROW + ")(); }"))
        # three more make ten: a full page to collect, paid once
        await ev("() => { closeSheet(); S.j.trials = { tried: 1, won: 1, kinds: {} }; S.j.vaults = 1; S.j.feggs = 1; openJournal('stickers'); }")
        rec('ten', await ev("() => ({ n: Object.keys(S.stickers).length, owed: stickerOwed(), btn: ui.sheet.querySelector('[data-do=\"stkpay\"]') && ui.sheet.querySelector('[data-do=\"stkpay\"]').textContent })"))
        await page.click('[data-do="stkpay"]')
        await page.wait_for_timeout(300)
        rec('paid', await ev("() => ({ gained: S.dust - __d0, pages: S.stickerPages, btn: !!ui.sheet.querySelector('[data-do=\"stkpay\"]'), page: journalAt })"))
        rec('older save', await ev("() => { closeSheet(); delete S.stickers; delete S.stickerPages; afterLoad(); return { s: S.stickers, p: S.stickerPages }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    want = ['biomes', 'bloom', 'catch', 'dive', 'q1', 'q10', 'wish']
    finish([
        ('a fresh game has no stickers', R['fresh']['got'] == 0 and R['fresh']['n'] > 40),
        ('hosted-only stickers are left out of a file page', not R['fresh']['hosted']),
        ('nothing is earned while the journal stays shut', R['shut'] == 0),
        ('what is already done counts as the journal opens', R['open']['got'] == want),
        ('the contents row says how many are new', '7 new stickers' in R['open']['row'] and '7 / ' in R['open']['row']),
        ('the page names the new ones and marks them', 'New: ' in R['page']['t'] and R['page']['on'] == 7 and R['page']['fresh'] == 7),
        ('the rest say how to earn them', 'Grant 25 wishes' in R['page']['t'] and 'Finish 100 quests' in R['page']['t']),
        ('hidden stickers stay hidden until found', R['page']['hiddenShown'] and 'A hidden sticker' in R['page']['t'] and 'Boop' not in R['page']['t']),
        ('no page to collect under ten', not R['page']['pay']),
        ('opened again, they are no longer new', 'new sticker' not in R['again']),
        ('ten stickers fill a page to collect', R['ten']['n'] == 10 and R['ten']['owed'] == 1 and 'Collect 25 stardust' in (R['ten']['btn'] or '')),
        ('a full page pays once', R['paid']['gained'] == 25 and R['paid']['pages'] == 1 and not R['paid']['btn'] and R['paid']['page'] == 'stickers'),
        ('an older save loads', R['older save'] == {'s': {}, 'p': 0}),
        ('no script errors', not errs),
    ])

asyncio.run(main())
