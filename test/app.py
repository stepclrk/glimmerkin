# The Google Play app's page (android/page.sh) as the app shows it: served from the app's own address, with a
# stand-in for window.GlimmerkinApp, the bridge the Android side adds. Nothing may be fetched from anywhere else: no
# account, no save server, no Google Fonts. The bridge's jobs are checked: the save copy and starting from it on a
# restored phone, pictures, the back button, notes, and bringing in a creature from a Keep a copy code.
import os, pathlib, tempfile, json, asyncio, mimetypes
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'android' / 'app' / 'src' / 'main' / 'assets'   # run `sh android/page.sh` first
SITE = 'https://appassets.androidplatform.net'
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)

ASKED, ELSEWHERE = [], []
async def serve(route):
    url = route.request.url
    if url.startswith(SITE + '/'):
        rel = url[len(SITE) + 1:].split('?')[0].split('#')[0] or 'index.html'
        ASKED.append(rel)
        f = (ASSETS / rel).resolve()
        if ASSETS in f.parents and f.is_file():
            return await route.fulfill(status=200, content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream', body=f.read_bytes())
        return await route.fulfill(status=404, body='')
    if url.startswith('data:') or url.startswith('blob:'): return await route.continue_()
    ELSEWHERE.append(url)
    return await route.abort()

# What the Android side does, in miniature. copy0 is the copy a restored phone starts with.
BRIDGE = """
window.__app = { copy: sessionStorage.getItem('__copy') || %s, pics: [], notes: null, asked: 0 };
window.GlimmerkinApp = {
  saveCopy(j) { __app.copy = j; sessionStorage.setItem('__copy', j); },   // kept over a reload, as the app's file is
  loadCopy() { return __app.copy; },
  savePicture(b64, name) { __app.pics.push({ name, size: b64.length }); return 'ok'; },
  setNotes(j) { __app.notes = JSON.parse(j); },
  askNotes() { __app.asked++; setTimeout(() => appNotesAnswer(true), 50); return 'asking'; }
};"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        errs = []
        async def phone(copy=None):
            ctx = await b.new_context(**p.devices['Pixel 7'])
            await ctx.add_init_script(BRIDGE % json.dumps(copy))
            page = await ctx.new_page(); page.on('pageerror', lambda e: errs.append(str(e)))
            await page.route('**/*', serve)
            await page.goto(SITE + '/index.html')
            await page.wait_for_function("typeof S !== 'undefined' && S && scene === 'home'")
            await page.wait_for_timeout(600)
            await page.evaluate("closeSheet(); ui.tray.hidden = true; S.pet.asleep = false; S.pet.rest = 100; updateHud()")
            return ctx, page
        ctx, page = await phone()
        ev = page.evaluate

        rec('app, not hosted', await ev("[APP, HOSTED, cloudKind]"))
        # Loaded for the game's own text (Latin), then checked: a face for other scripts stays unloaded until needed.
        await ev("Promise.all([document.fonts.load('800 16px Nunito', 'Glimmerkin'), document.fonts.load('16px \"Mystery Quest\"', 'Glimmerkin')]).then(() => true)")
        rec('typefaces from the app', await ev("[document.fonts.check('800 16px Nunito', 'Glimmerkin'), document.fonts.check('16px \"Mystery Quest\"', 'Glimmerkin'), [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).sort().join(',')]"))
        await page.screenshot(path=SHOTS + '/app_nest.png')

        # The save copy follows a change, a moment later.
        await ev("S.pet.name = 'Bramble'; save()")
        await page.wait_for_function("__app.copy && JSON.parse(__app.copy).pet.name === 'Bramble'", timeout=6000)
        rec('save copy', await ev("JSON.parse(__app.copy).pet.name"))

        # The ? sheet: how progress is kept, Keep a copy, Bring in a creature and Notes; no home screen offer.
        await page.click('#btn-help'); await page.wait_for_function("!ui.sheet.hidden")
        rec('help sheet', await ev("({ note: [...ui.sheet.querySelectorAll('p.dim')].pop().textContent, btns: [...ui.sheet.querySelectorAll('.btns button')].map(b => b.textContent), home: !!ui.sheet.querySelector('[data-do=home]'), links: ui.sheet.querySelectorAll('a[href]').length })"))
        await page.screenshot(path=SHOTS + '/app_help.png')

        # The back button: a step back while something is open, false at the bare nest so the app closes.
        rec('back closes the sheet', await ev("[appBack(), ui.sheet.hidden]"))
        rec('back at the bare nest', await ev("appBack()"))
        await ev("openJournal()"); await page.wait_for_function("!ui.sheet.hidden")
        rec('back from the journal', await ev("[appBack(), ui.sheet.hidden]"))

        # Neighbours need the website: no way in.
        rec('no neighbours', await ev("nbCan()"))

        # A picture goes to the app, not a download.
        await ev("keepPicture((c, w, h) => { c.fillStyle = '#c9f'; c.fillRect(0, 0, w, h); }, 100, 80, S.pet.name, Date.now())")
        await page.wait_for_function("__app.pics.length === 1", timeout=5000)
        rec('picture', await ev("[__app.pics[0].name, __app.pics[0].size > 1000, document.querySelector('#toast') ? document.querySelector('#toast').textContent : '']"))

        # Notes: switching one on asks the app, and the list goes to the app.
        await ev("openNotes('')"); await page.wait_for_function("!ui.sheet.hidden")
        rec('notes sheet', await ev("[!!ui.sheet.querySelector('[data-k=today]'), ui.sheet.textContent.includes('home screen')]"))
        await page.click('#sheet [data-k="today"]')
        await page.wait_for_function("__app.notes && __app.notes.prefs && __app.notes.prefs.today", timeout=6000)
        rec('notes on', await ev("[__app.asked, !!notePrefs().today, __app.notes.name, Array.isArray(__app.notes.events)]"))
        await ev("closeSheet()")

        # Bring in a creature: a bad code is refused with a reason, a good one replaces the creature after a yes.
        await page.click('#btn-help'); await page.wait_for_function("!ui.sheet.hidden")
        await page.click('#sheet [data-do="bring"]'); await page.wait_for_function("!!document.getElementById('bring-code')")
        await page.fill('#bring-code', 'GLIM1.not-a-save')
        await page.click('#sheet [data-do="next"]'); await page.wait_for_function("!!ui.sheet.querySelector('.dim')")
        rec('bad code', await ev("ui.sheet.querySelector('p.dim').textContent"))
        code = await ev("(() => { const d = JSON.parse(JSON.stringify(S)); d.pet.name = 'Pip'; d.quests = 7; return 'GLIM1.' + btoa(unescape(encodeURIComponent(JSON.stringify(d)))); })()")
        await page.fill('#bring-code', code)
        await page.click('#sheet [data-do="next"]'); await page.wait_for_function("!!ui.sheet.querySelector('[data-do=yes]')")
        rec('bring in asks', await ev("[ui.sheet.querySelector('h2').textContent, ui.sheet.textContent.includes('Bramble')]"))
        await page.screenshot(path=SHOTS + '/app_bring.png')
        async with page.expect_navigation():
            await page.click('#sheet [data-do="yes"]')
        await page.wait_for_function("typeof S !== 'undefined' && S && scene === 'home'")
        rec('brought in', await ev("[S.pet.name, S.quests, JSON.parse(__app.copy).pet.name]"))
        saved = await ev("__app.copy")
        await ctx.close()

        # A restored phone: the WebView's storage is empty, the app's copy is there, and the game starts from it.
        ctx2, page2 = await phone(saved)
        rec('restored phone', await page2.evaluate("S.pet.name"))
        await ctx2.close()
        await b.close()

        rec('fetched from elsewhere', ELSEWHERE)
        rec('asked of the app', sorted(set(ASKED)))
        rec('errors', errs)
        R = RESULTS
        finish([
            ('app flag', R['app, not hosted'] == [True, False, '']),
            ('typefaces', R['typefaces from the app'][0] and R['typefaces from the app'][1]),
            ('save copy', R['save copy'] == 'Bramble'),
            ('help note', 'saved on this phone' in R['help sheet']['note'] and R['help sheet']['links'] == 0),
            ('help buttons', all(x in R['help sheet']['btns'] for x in ['Keep a copy', 'Bring in', 'Notes']) and not R['help sheet']['home']),
            ('back closes', R['back closes the sheet'] == [True, True] and R['back from the journal'] == [True, True]),
            ('back leaves', R['back at the bare nest'] is False),
            ('no neighbours', R['no neighbours'] is False),
            ('picture', R['picture'][0].endswith('.png') and R['picture'][1] and 'photos' in R['picture'][2]),
            ('notes sheet', R['notes sheet'] == [True, False]),
            ('notes on', R['notes on'][0] == 1 and R['notes on'][1] and R['notes on'][2] == 'Bramble' and R['notes on'][3]),
            ('bad code', 'could not be read' in R['bad code']),
            ('bring in asks', R['bring in asks'] == ['Bring in Pip?', True]),
            ('brought in', R['brought in'] == ['Pip', 7, 'Pip']),
            ('restored', R['restored phone'] == 'Pip'),
            ('nothing from elsewhere', R['fetched from elsewhere'] == []),
            ('only the page and its typefaces', all(a == 'index.html' or a.startswith('fonts/') for a in R['asked of the app'])),
            ('no errors', R['errors'] == []),
        ])

asyncio.run(main())
