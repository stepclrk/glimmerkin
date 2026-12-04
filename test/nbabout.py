# Neighbours out and about (spec 4.4.29) in a phone-sized headless browser, against a stand-in for the server's
# neighbour routes: neighbours' real Glimmerkins entered in a best-dressed Saturday fair and told their places, the
# place shown to the owner in While you were away, and a neighbour's Glimmerkin dropping by the nest, tapped, waved to
# and visited back. The game from a file has neither.
import os, pathlib, tempfile, json, asyncio, time
from urllib.parse import urlparse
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
ELDER = "(name, seed, form) => ({ name, seed, xp: 99999, diet: { [form]: 3 }, marks: [], form, tricks: [], born: 1, done: 2, quests: 40 })"
WEEK = "([dow, id]) => { window.fairDow = () => dow; const base = 7 * 3000 + 5; let k = base; while (FAIR_CONTESTS[Math.floor(k / 7) % FAIR_CONTESTS.length] !== id) k += 7; const day = k + (dow + 1) % 7; window.localDay = () => day; return fairKey(); }"

TUFT = {'name': 'Tuft', 'seed': 99, 'xp': 900, 'diet': {'bloom': 2}, 'marks': ['freckles'], 'form': 'bloom', 'wear': {'head': 'wizard', 'neck': 'scarf', 'face': 'specs'}}
HOOT = {'name': 'Hoot', 'seed': 4242, 'xp': 160, 'diet': {'tide': 1}, 'marks': []}
NEST = {'pet': TUFT, 'littles': [{'name': 'Pip', 'kind': 'ember', 'seed': 7, 'xp': 200}], 'gen': 1, 'quests': 12}
STATE = {}
def reset():
    now = int(time.time() * 1000)
    STATE.clear(); STATE.update({'save': None, 'rev': 0, 'marks': [],
        'nb': {'code': 'KM7Q-3XPA', 'max': 24, 'asks': [], 'gifts': [],
               'neighbours': [{'username': 'cyowl', 'creature': 'Hoot', 'form': 'Hatchling', 'mutual': True, 'gifted': False, 'marked': None, 'pet': HOOT},
                              {'username': 'bobadger', 'creature': 'Tuft', 'form': 'Mythic', 'mutual': True, 'gifted': False, 'marked': None, 'pet': TUFT},
                              {'username': 'dawren', 'creature': None, 'form': None, 'mutual': False, 'gifted': False, 'marked': None, 'pet': None}],
               'news': [{'id': 9, 'from': 'bobadger', 'kind': 'fair', 'item': '2', 'at': now - 60000, 'creature': 'Tuft', 'pet': TUFT}]}})

async def reply(route, status, body):
    await route.fulfill(status=status, content_type='application/json', body=json.dumps(body))

async def serve(route):
    req = route.request; url = req.url; path = urlparse(url).path; m = req.method
    body = json.loads(req.post_data) if req.post_data else {}
    if url.startswith(SITE + '/api/'):
        nb = STATE['nb']
        if path == '/api/me': return await reply(route, 200, {'id': 'acc-ann', 'username': 'annfox', 'role': 'player', 'mustChangePassword': False})
        if path == '/api/save' and m == 'GET': return await reply(route, 200, {'save': STATE['save'], 'savedAt': None, 'rev': STATE['rev']})
        if path == '/api/save' and m == 'PUT':
            STATE['save'] = body.get('save'); STATE['rev'] += 1
            return await reply(route, 200, {'savedAt': STATE['save'].get('savedAt'), 'rev': STATE['rev']})
        if path == '/api/neighbours' and m == 'GET': return await reply(route, 200, nb)
        if path == '/api/marks/seen':
            nb['news'] = []; return await reply(route, 200, nb)
        if path == '/api/marks':
            STATE['marks'].append(body)
            if body.get('kind') != 'fair':
                for n in nb['neighbours']:
                    if n['username'] == body.get('to'): n['marked'] = body.get('kind')
            return await reply(route, 200, nb)
        if path == '/api/neighbours/nest': return await reply(route, 200, {'username': 'bobadger', 'nest': NEST})
        return await reply(route, 404, {'error': 'not_found', 'message': 'There is nothing at this address.'})
    if url.startswith(SITE + '/play'): return await route.fulfill(status=200, content_type='text/html; charset=utf-8', body=GAME)
    if url.startswith(SITE): return await route.fulfill(status=404, body='')
    if url.startswith('file:'): return await route.continue_()
    return await route.abort()

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True, service_workers='block')
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'Failed to load resource' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.route('**/*', serve)
        ev = page.evaluate
        reset()
        await page.goto(SITE + '/play'); await page.wait_for_function("typeof cloudReady !== 'undefined' && cloudReady", timeout=10000)
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 2; S.elders = [mk('Ember', 111, 'ember')]; S.pet.asleep = false; S.pet.rest = 100; afterLoad(); DROP.CHANCE = 0; save(); }", ELDER)
        # the place a neighbour's fair gave your Glimmerkin
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'While you were away'", timeout=10000)
        rec('away', await ev("({ text: document.querySelector('#sheet').textContent, name: S.pet.name, wave: !!document.querySelector('#sheet [data-do=\"wave\"]') })"))
        await ev("closeSheet()")

        # a best-dressed Saturday: two neighbours entered as they are dressed, one villager
        await ev(WEEK, [6, 'dressed'])
        await ev("() => { S.pet.wear = { neck: 'scarf' }; openFair(); }"); await page.wait_for_timeout(300)
        rec('fair sheet', await ev("() => ({ text: ui.sheet.textContent, cards: ui.sheet.querySelectorAll('canvas[data-ic^=\"nbpet:n\"]').length, rivals: fairRivals().map(r => [r.name, r.nb || null, Math.round(r.score * 100)]) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbabout-1-fair.png'))
        want = await ev("() => { const riv = fairRivals(), all = riv.map(r => r.score).concat([dressScore(S.pet)]); return riv.filter(r => r.nb).map(r => ({ to: r.nb, kind: 'fair', item: String(1 + all.filter(x => x > r.score).length) })); }")
        await page.click('#sheet [data-do="go"]')
        await page.wait_for_function("ui.sheet.textContent.includes('rosette')")
        await page.wait_for_timeout(400)
        rec('told', {'sent': [x for x in STATE['marks'] if x.get('kind') == 'fair'], 'want': want})
        await ev("closeSheet()")
        # a weekend of little games: villagers only
        await ev(WEEK, [6, 'games'])
        rec('games rivals', await ev("() => fairRivals().filter(r => r.nb).length"))

        # dropping by: none when the roll says no
        await ev("() => { window.fairDow = () => 3; delete window.localDay; }")
        await page.wait_for_timeout(300)
        rec('none', await ev("() => ({ who: nbDropper(), drawn: !!home.nbv })"))
        await ev("() => { DROP.CHANCE = 1; }")
        await page.wait_for_function("!!home.nbv", timeout=5000)
        await page.wait_for_timeout(600)
        rec('dropped', await ev("() => ({ u: home.nbv.u, hit: homeHit({ x: home.nbv.x, y: home.nbv.y - home.nbv.s * 0.5 }), left: home.nbv.x < home.cx })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbabout-2-dropping-by.png'))
        # tapping it
        pt = await ev("() => ({ x: home.nbv.x, y: home.nbv.y - home.nbv.s * 0.5 })")
        await page.mouse.click(pt['x'], pt['y'])
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent.includes('has come over')")
        rec('drop sheet', await ev("ui.sheet.textContent"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbabout-3-drop-sheet.png'))
        u = RESULTS['dropped']['u']
        await page.click('#sheet [data-do="wave"]')
        await page.wait_for_function("ui.sheet.hidden")
        rec('waved', {'last': STATE['marks'][-1], 'toast': await ev(TOAST), 'n': len(STATE['marks'])})
        await page.mouse.click(pt['x'], pt['y'])
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent.includes('has come over')")
        rec('waved today', await ev("!!ui.sheet.querySelector('[data-do=\"wave\"].locked')"))
        await page.click('#sheet [data-do="wave"]', force=True)   # aria-disabled: Playwright would wait for it to be enabled
        await page.wait_for_function("document.getElementById('toast').textContent.startsWith('You left something')")
        rec('waved today tap', {'toast': await ev(TOAST), 'marks': len(STATE['marks']), 'open': await ev("!ui.sheet.hidden")})
        await page.click('#sheet [data-do="visit"]')
        await page.wait_for_function("ui.sheet.querySelector('h2').textContent.endsWith('nest')")
        rec('visited back', await ev("ui.sheet.querySelector('h2').textContent"))
        await ev("closeSheet()")
        # asleep: nobody drops by
        await ev("() => { S.pet.asleep = true; }"); await page.wait_for_timeout(300)
        rec('asleep', await ev("() => !!home.nbv"))
        await ev("() => { S.pet.asleep = false; }")

        # the game from a file: no neighbours anywhere
        page3 = await ctx.new_page(); await page3.goto(FILE_PAGE); await page3.wait_for_timeout(800)
        rec('file', await page3.evaluate("() => { DROP.CHANCE = 1; return { about: nbAbout().length, drop: nbDropper(), fair: nbFairEntrants().length }; }"))
        await b.close()
    R = RESULTS
    finish([
        ('fair place told', R['away']['name'] + ' came second at bobadger\'s fair' in R['away']['text'] and 'Blue rosette' in R['away']['text'] and not R['away']['wave']),
        ('neighbours entered', R['fair sheet']['cards'] == 2 and 'Tuft' in R['fair sheet']['text'] and 'Hoot' in R['fair sheet']['text'] and 'Neighbour' in R['fair sheet']['text'] and 'And from the village: Ember' in R['fair sheet']['text']),
        ('scored by what they wear', [r[1] for r in R['fair sheet']['rivals']] == [None, 'cyowl', 'bobadger'] and R['fair sheet']['rivals'][2][2] > R['fair sheet']['rivals'][1][2]),
        ('places told', sorted(R['told']['sent'], key=lambda x: x['to']) == sorted(R['told']['want'], key=lambda x: x['to']) and len(R['told']['want']) == 2),
        ('only best dressed', R['games rivals'] == 0),
        ('nobody by chance', R['none']['who'] is None and not R['none']['drawn']),
        ('drops by on the left', R['dropped']['u'] in ('bobadger', 'cyowl') and R['dropped']['hit'] == {'k': 'nbv'} and R['dropped']['left']),
        ('drop sheet', 'has come over' in R['drop sheet'] and "From " + R['dropped']['u'] + "'s nest" in R['drop sheet']),
        ('wave', R['waved']['last'] == {'to': R['dropped']['u'], 'kind': 'wave'} and 'waves to' in R['waved']['toast']),
        ('one wave a day', R['waved today']),
        ('a second wave says why, and sends nothing', R['waved today tap']['toast'].startswith('You left something for ') and R['waved today tap']['toast'].endswith(' today. Leave another tomorrow.') and R['waved today tap']['marks'] == R['waved']['n'] and R['waved today tap']['open']),
        ('visit back', R['visited back'].endswith("'s nest")),
        ('not while asleep', R['asleep'] is False),
        ('not from a file', R['file'] == {'about': 0, 'drop': None, 'fair': 0}),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
