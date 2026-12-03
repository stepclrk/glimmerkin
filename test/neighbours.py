# Drives neighbours in a phone-sized headless browser. The built page is served as if from the hosted site, and every
# request is answered here by a small stand-in for the server's neighbour routes (server/test/neighbours.test.js
# checks the real ones): gifts waiting at start-up, the Neighbours sheet, saying yes, a wrong code, visiting a nest,
# sharing and copying your code, sending a gift, removing a neighbour, a guest, and the game from a file.
import os, pathlib, tempfile, json, asyncio, copy, time
from urllib.parse import urlparse, parse_qs
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = (ROOT / 'dist' / 'index.html').read_bytes()       # run `sh build.sh` first
FILE_PAGE = (ROOT / 'dist' / 'index.html').as_uri()
SITE = 'https://glimmerkin.test'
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
TOAST = "document.getElementById('toast').textContent"

NEST = {'pet': {'name': 'Tuft', 'seed': 99, 'xp': 900, 'diet': {'bloom': 2}, 'marks': ['freckles'], 'form': 'bloom'},
        'littles': [{'name': 'Pip', 'kind': 'ember', 'seed': 7, 'xp': 200, 'rare': 'frost', 'path': 'adv'}, {'name': 'Wren', 'kind': 'gale', 'seed': 8, 'xp': 3}], 'gen': 2, 'quests': 41}
STATE = {}
def reset(signed_in=True):
    STATE.clear(); STATE.update({'signed_in': signed_in, 'save': None, 'rev': 0, 'calls': [],
        'nb': {'code': 'KM7Q-3XPA', 'neighbours': [{'username': 'bobadger', 'creature': 'Tuft', 'form': 'Mythic', 'mutual': True, 'gifted': False, 'marked': None}],
               'asks': [{'username': 'cyowl'}], 'gifts': [{'id': 1, 'from': 'bobadger', 'item': 'bloom'}, {'id': 2, 'from': 'cyowl', 'item': 'glow'}], 'max': 24,
               'news': [{'id': 5, 'from': 'bobadger', 'kind': 'heart', 'item': None, 'at': int(time.time() * 1000) - 600000, 'creature': 'Tuft', 'pet': NEST['pet']},
                        {'id': 4, 'from': 'bobadger', 'kind': 'thanks', 'item': 'tide', 'at': int(time.time() * 1000) - 90000000, 'creature': 'Tuft', 'pet': NEST['pet']}]}})

def reply(route, status, body):
    return route.fulfill(status=status, content_type='application/json', body=json.dumps(body))

async def serve(route):
    req = route.request; url = req.url; u = urlparse(url); path = u.path; m = req.method
    body = {}
    if req.post_data:
        try: body = json.loads(req.post_data)
        except Exception: body = {}
    if url.startswith(SITE + '/api/'):
        STATE['calls'].append(m + ' ' + path)
        if not STATE['signed_in']: return await reply(route, 401, {'error': 'signed_out', 'message': 'You are not signed in. Sign in and try again.'})
        nb = STATE['nb']
        if path == '/api/me': return await reply(route, 200, {'id': 'acc-ann', 'username': 'annfox', 'role': 'player', 'mustChangePassword': False})
        if path == '/api/save' and m == 'GET': return await reply(route, 200, {'save': STATE['save'], 'savedAt': None, 'rev': STATE['rev']})
        if path == '/api/save' and m == 'PUT':
            STATE['save'] = body.get('save'); STATE['rev'] += 1
            return await reply(route, 200, {'savedAt': STATE['save'].get('savedAt'), 'rev': STATE['rev']})
        if path == '/api/neighbours' and m == 'GET': return await reply(route, 200, nb)
        if path == '/api/neighbours' and m == 'POST':
            code = str(body.get('code', '')).upper().replace(' ', '').replace('-', '')
            if code != 'ZZZZ2222': return await reply(route, 404, {'error': 'no_such_code', 'message': 'Nobody has that code. Check it with whoever gave it to you.'})
            nb['neighbours'].append({'username': 'dawren', 'creature': None, 'form': None, 'mutual': False, 'gifted': False})
            return await reply(route, 200, nb)
        if path == '/api/neighbours/accept':
            nb['asks'] = [a for a in nb['asks'] if a['username'] != body.get('username')]
            nb['neighbours'].append({'username': body.get('username'), 'creature': 'Hoot', 'form': 'Hatchling', 'mutual': True, 'gifted': False})
            return await reply(route, 200, nb)
        if path == '/api/marks/seen':
            STATE['seen'] = True; nb['news'] = []
            return await reply(route, 200, nb)
        if path == '/api/marks':
            STATE.setdefault('marks', []).append(body)
            for n in nb['neighbours']:
                if n['username'] == body.get('to'): n['marked'] = body.get('kind')
            return await reply(route, 200, nb)
        if path == '/api/neighbours/code':
            nb['code'] = 'NEWC-QDE2'
            return await reply(route, 200, nb)
        if path == '/api/neighbours/remove':
            nb['neighbours'] = [n for n in nb['neighbours'] if n['username'] != body.get('username')]
            nb['asks'] = [a for a in nb['asks'] if a['username'] != body.get('username')]
            return await reply(route, 200, nb)
        if path == '/api/neighbours/nest':
            who = parse_qs(u.query).get('username', [''])[0]
            if who != 'bobadger': return await reply(route, 404, {'error': 'not_neighbours', 'message': 'You can only visit a neighbour who has added you back.'})
            return await reply(route, 200, {'username': 'bobadger', 'nest': NEST})
        if path == '/api/gifts':
            STATE['gift'] = body
            for n in nb['neighbours']:
                if n['username'] == body.get('to'): n['gifted'] = True
            return await reply(route, 200, nb)
        if path == '/api/gifts/open':
            got = nb['gifts']; nb['gifts'] = []
            return await reply(route, 200, {'gifts': got})
        return await reply(route, 404, {'error': 'not_found', 'message': 'There is nothing at this address.'})
    if url.startswith(SITE + '/play'): return await route.fulfill(status=200, content_type='text/html; charset=utf-8', body=GAME)
    if url.startswith(SITE): return await route.fulfill(status=404, body='')
    if url.startswith('file:'): return await route.continue_()
    return await route.abort()

PREP = "() => { closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pantry = { bloom: 2, ember: 1 }; save(); }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True, service_workers='block', permissions=['clipboard-read', 'clipboard-write'])
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'Failed to load resource' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.route('**/*', serve)
        ev = page.evaluate
        # signed in, with two gifts and an ask waiting
        reset(True)
        await page.goto(SITE + '/play'); await page.wait_for_function("typeof cloudReady !== 'undefined' && cloudReady", timeout=10000)
        await ev(PREP)
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'While you were away'", timeout=10000)
        await page.wait_for_timeout(300)
        rec('away', await ev("({ text: document.querySelector('#sheet').textContent, seen: true })"))
        rec('away seen', STATE.get('seen'))
        await page.screenshot(path=SHOTS + '/n0_away.png')
        await page.click('#sheet [data-do="wave"][data-u="bobadger"]')
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Waved')")
        rec('waved', {'marks': list(STATE.get('marks') or []), 'toast': await ev(TOAST)})
        await page.click('#sheet [data-do="gifts"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'Gifts from your neighbours'")
        rec('gifts sheet', await ev("document.querySelector('#sheet').textContent"))
        await page.screenshot(path=SHOTS + '/n1_gifts.png')
        await ev("S.req = { day: localDay(), list: [{ k: 'dust', n: 30, who: 'Wren', why: 'for the lamp fund', fav: 1 }], done: [true] }")   # no request to fill: the berries go to the pantry
        await page.click('#sheet [data-do="open"]')
        await page.wait_for_function("ui.sheet.hidden")
        rec('opened', await ev("({ bloom: S.pantry.bloom, glow: S.pantry.glow, got: S.j.got, toast: %s })" % TOAST))
        # the journal's Neighbours button (with a stand-in share sheet, as on a phone)
        await ev("navigator.share = d => { window.shared = d; return Promise.resolve(); }")
        await ev("openJournal()")
        rec('button', await ev("!!document.querySelector('#sheet [data-do=\"nb\"]')"))
        await page.click('#sheet [data-do="nb"]')
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'Neighbours'")
        rec('sheet', await ev("document.querySelector('#sheet').textContent"))
        await page.screenshot(path=SHOTS + '/n2_sheet.png')
        # giving the code: the share sheet, a copy, and the code itself selectable by hand
        await page.click('#sheet [data-do="share"]')
        await page.wait_for_function("!!window.shared")
        await page.click('#sheet [data-do="copy"]')
        await page.wait_for_function("document.getElementById('toast').textContent.includes('Copied')")
        rec('give', await ev("(async () => ({ shared: window.shared, clip: await navigator.clipboard.readText(), toast: %s, select: getComputedStyle(document.getElementById('nb-mine')).userSelect }))()" % TOAST))
        # a new code, after saying what happens to the old one
        await page.click('#sheet [data-do="newcode"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'A new code'")
        rec('new code sheet', await ev("document.querySelector('#sheet').textContent"))
        await page.click('#sheet [data-do="back"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'Neighbours'")
        rec('kept', 'calls' in STATE and not any(c.endswith('/api/neighbours/code') for c in STATE['calls']))
        await page.click('#sheet [data-do="newcode"]'); await page.click('#sheet [data-do="go"]')
        await page.wait_for_function("document.querySelector('#nb-mine') && document.querySelector('#nb-mine').textContent === 'NEWC-QDE2'")
        rec('new code', await ev(TOAST))
        # saying yes to an ask
        await page.click('#sheet [data-do="yes"][data-u="cyowl"]')
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Your neighbours · 2')")
        rec('yes', await ev("({ toast: %s, asks: NB.data.asks.length })" % TOAST))
        # a wrong code, then a right one
        await page.fill('#nb-code', 'zzzz-zzzz'); await page.click('#nb-form button')
        await page.wait_for_function("document.getElementById('toast').textContent.includes('Nobody has that code')")
        await page.fill('#nb-code', 'zzzz 2222'); await page.click('#nb-form button')
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Waiting for a yes')")
        rec('asked', await ev("({ toast: %s, sheet: document.querySelector('#sheet').textContent.includes('dawren') })" % TOAST))
        # visiting
        await page.click('#sheet [data-do="visit"][data-u="bobadger"]')
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'Tuft\\'s nest'")
        await page.wait_for_timeout(300)
        rec('visit', await ev("""(() => { const k = document.querySelector('#sheet canvas[data-ic="npic"]'), d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; let lit = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
          return { text: document.querySelector('#sheet p').textContent, lit, pic: NB.pic.ls.map(l => [l.name, l.rare || null, l.path || null]), visits: S.j.visits }; })()"""))
        await page.screenshot(path=SHOTS + '/n3_visit.png')
        # the wave left from While you were away is today's mark for bobadger, so the marks wait for tomorrow
        rec('marked already', await ev("({ dis: document.querySelectorAll('#sheet [data-do=\"mark\"][disabled]').length, text: document.querySelector('#sheet').textContent, el: !!NB.pic.el })"))
        nb = STATE['nb']; nb['neighbours'][0]['marked'] = None
        await ev("NB.data.neighbours[0].marked = null; visitSheet()")
        await page.click('#sheet [data-do="mark"][data-k="heart"]')
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('You left a heart today')")
        rec('left heart', {'marks': STATE.get('marks'), 'toast': await ev(TOAST), 'j': await ev("S.j.marks")})
        # sending a berry from the visit
        await page.click('#sheet [data-do="gift"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'A gift for bobadger'")
        before = await ev("S.pantry.bloom")
        await page.click('#sheet [data-do="send"][data-k="bloom"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'Neighbours'")
        rec('sent', await ev("({ bloom: S.pantry.bloom, before: %d, toast: %s, sentDone: !!document.querySelector('#sheet [data-do=\"gift\"][data-u=\"bobadger\"][disabled]'), j: S.j.sent })" % (before, TOAST)))
        rec('gift body', STATE.get('gift'))
        # removing
        await page.click('#sheet [data-do="remove"][data-u="cyowl"]')
        await page.wait_for_function("document.querySelector('#sheet').textContent.includes('Your neighbours · 1')")
        rec('removed', True)
        await ev("closeSheet()")
        # a guest on the hosted site: the button is there and says what is needed
        reset(False)
        page2 = await ctx.new_page(); await page2.route('**/*', serve)
        page2.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page2.goto(SITE + '/play'); await page2.wait_for_timeout(1500)
        await page2.evaluate(PREP)
        await page2.evaluate("openJournal()"); await page2.click('#sheet [data-do="nb"]')
        rec('guest', await page2.evaluate("document.querySelector('#sheet').textContent"))
        await page2.close()
        # the game from a file has no Neighbours button
        page3 = await ctx.new_page(); await page3.goto(FILE_PAGE); await page3.wait_for_timeout(800)
        await page3.evaluate(PREP); await page3.evaluate("openJournal()")
        rec('file', await page3.evaluate("!!document.querySelector('#sheet [data-do=\"nb\"]')"))
        await b.close()
    R = RESULTS
    finish([
        ('away at start-up', "Tuft left a heartbobadger · just now" in R['away']['text'] and 'bobadger says thank you' in R['away']['text'] and 'Tideplum' in R['away']['text'] and '2 gifts wait' in R['away']['text'] and R['away seen']),
        ('wave back', R['waved']['marks'] == [{'to': 'bobadger', 'kind': 'wave'}] and 'waves to bobadger' in R['waved']['toast']),
        ('marks wait a day', R['marked already']['dis'] == 4 and 'Leave another tomorrow' in R['marked already']['text'] and 'came along' in R['marked already']['text'] and R['marked already']['el']),
        ('heart left', R['left heart']['marks'][-1] == {'to': 'bobadger', 'kind': 'heart'} and 'leaves a heart for Tuft' in R['left heart']['toast'] and R['left heart']['j'] == 1),
        ('gifts at start-up', 'bobadger' in R['gifts sheet'] and 'cyowl' in R['gifts sheet']),
        ('opened into the pantry', R['opened']['bloom'] == 3 and R['opened']['glow'] == 1 and R['opened']['got'] == 2 and 'in your pantry' in R['opened']['toast']),
        ('journal button', R['button']),
        ('sheet', 'KM7Q-3XPA' in R['sheet'] and 'Asking to be neighbours' in R['sheet'] and 'cyowl' in R['sheet'] and 'Tuft' in R['sheet'] and 'Your neighbours · 1' in R['sheet']),
        ('share sheet', 'KM7Q-3XPA' in R['give']['shared']['text'] and SITE + '/play' in R['give']['shared']['text']),
        ('copied', R['give']['clip'] == 'KM7Q-3XPA' and 'Copied KM7Q-3XPA' in R['give']['toast']),
        ('code selectable', R['give']['select'] == 'text'),
        ('new code says what happens', 'KM7Q-3XPA will stop working' in R['new code sheet'] and 'neighbours stay' in R['new code sheet']),
        ('keeping the code', R['kept']),
        ('new code', 'NEWC-QDE2' in R['new code'] and 'no longer works' in R['new code']),
        ('saying yes', 'neighbours now' in R['yes']['toast'] and R['yes']['asks'] == 0),
        ('asking by code', R['asked']['sheet'] and 'Asked.' in R['asked']['toast']),
        ('visit drawn', R['visit']['lit'] > 5000 and "bobadger's Glimmerkin" in R['visit']['text'] and 'Pip and Wren' in R['visit']['text'] and '41 quests' in R['visit']['text'] and R['visit']['visits'] == 1),
        ('visit keeps forms', R['visit']['pic'] == [['Pip', 'frost', 'adv'], ['Wren', None, None]]),
        ('berry sent', R['sent']['bloom'] == R['sent']['before'] - 1 and 'You sent a Bloomberry to bobadger' in R['sent']['toast'] if 'Bloomberry' in R['sent']['toast'] else R['sent']['bloom'] == R['sent']['before'] - 1 and 'to bobadger' in R['sent']['toast']),
        ('once a day', R['sent']['sentDone'] and R['sent']['j'] == 1 and R['gift body'] == {'to': 'bobadger', 'item': 'bloom'}),
        ('removed', R['removed']),
        ('guest', 'need an account' in R['guest']),
        ('not from a file', R['file'] is False),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
