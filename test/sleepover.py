# Sleepovers (spec 4.4.29) in a phone-sized headless browser, against a stand-in for the server's neighbour routes: asking
# a neighbour to have a little to stay, waiting for the yes, the little leaving the nest, coming home in the morning with
# a picture and a friend, an ask turned down, ending early; and, as the neighbour, an ask to say yes to and a guest
# staying in the nest.
import os, pathlib, tempfile, json, asyncio, time
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = (ROOT / 'dist' / 'index.html').read_bytes()       # run `sh build.sh` first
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
TUFT = {'name': 'Tuft', 'seed': 99, 'xp': 900, 'diet': {'bloom': 2}, 'marks': [], 'form': 'bloom'}
WREN = {'name': 'Wren', 'kind': 'gale', 'seed': 8, 'xp': 3}
SORREL = {'name': 'Sorrel', 'kind': 'tide', 'seed': 777, 'xp': 40}
STATE = {}
def reset():
    STATE.clear(); STATE.update({'save': None, 'rev': 0, 'calls': [], 'home': None,
        'nb': {'code': 'KM7Q-3XPA', 'max': 24, 'asks': [], 'gifts': [], 'news': [], 'sleep': None, 'sleepAsks': [], 'guests': [],
               'neighbours': [{'username': 'bobadger', 'creature': 'Tuft', 'form': 'Mythic', 'mutual': True, 'gifted': False, 'marked': None, 'pet': TUFT}]}})

async def reply(route, status, body):
    await route.fulfill(status=status, content_type='application/json', body=json.dumps(body))

async def serve(route):
    req = route.request; url = req.url; path = urlparse(url).path; m = req.method
    body = json.loads(req.post_data) if req.post_data else {}
    if url.startswith(SITE + '/api/'):
        nb = STATE['nb']; STATE['calls'].append((m, path, body))
        if path == '/api/me': return await reply(route, 200, {'id': 'acc-ann', 'username': 'annfox', 'role': 'player', 'mustChangePassword': False})
        if path == '/api/save' and m == 'GET': return await reply(route, 200, {'save': STATE['save'], 'savedAt': None, 'rev': STATE['rev']})
        if path == '/api/save' and m == 'PUT':
            STATE['save'] = body.get('save'); STATE['rev'] += 1
            return await reply(route, 200, {'savedAt': STATE['save'].get('savedAt'), 'rev': STATE['rev']})
        if path == '/api/neighbours' and m == 'GET': return await reply(route, 200, nb)
        if path == '/api/sleepovers':
            nb['sleep'] = {'id': 31, 'to': body['to'], 'state': 'asked', 'back': None, 'little': body['little']}
            return await reply(route, 200, nb)
        if path == '/api/sleepovers/cancel':
            if nb['sleep'] and nb['sleep']['id'] == body.get('id'): nb['sleep'] = None
            nb['sleepAsks'] = [a for a in nb['sleepAsks'] if a['id'] != body.get('id')]
            return await reply(route, 200, nb)
        if path == '/api/sleepovers/accept':
            a = [a for a in nb['sleepAsks'] if a['id'] == body.get('id')][0]
            nb['sleepAsks'].remove(a); nb['guests'].append({'id': a['id'], 'from': a['from'], 'little': a['little'], 'back': int(time.time() * 1000) + 36000000})
            return await reply(route, 200, nb)
        if path == '/api/sleepovers/home':
            nb['sleep'] = None
            return await reply(route, 200, {'host': 'bobadger', 'friend': WREN, 'pet': TUFT})
        return await reply(route, 404, {'error': 'not_found', 'message': 'There is nothing at this address.'})
    if url.startswith(SITE + '/play'): return await route.fulfill(status=200, content_type='text/html; charset=utf-8', body=GAME)
    if url.startswith(SITE): return await route.fulfill(status=404, body='')
    return await route.abort()

REFRESH = "() => nbAsk('GET', '/api/neighbours')"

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
        await ev("() => { closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; const r = RNG(5); while (S.littles.length < 3) S.littles.push(newLittle(['tide', 'ember', 'gale'][S.littles.length], r)); S.party = S.littles.map(l => l.id); S.pet.asleep = false; DROP.CHANCE = 0; afterLoad(); save(); }")
        await page.wait_for_timeout(2200); await ev("closeSheet()")
        rec('old save', await ev("() => { delete S.sleep; afterLoad(); return S.sleep; }"))

        # asking: from the Neighbours sheet, choosing a little
        await ev("openNeighbours()"); await page.wait_for_function("!!document.querySelector('#sheet [data-do=\"sleep\"]')")
        await page.click('#sheet [data-do="sleep"]')
        await page.wait_for_function("document.querySelector('#sheet h2').textContent.startsWith('A sleepover at')")
        rec('pick', await ev("({ h2: document.querySelector('#sheet h2').textContent, picks: document.querySelectorAll('#sheet [data-do=\"go\"]').length })"))
        await page.screenshot(path=os.path.join(SHOTS, 'sleep-1-pick.png'))
        lid = await ev("S.littles[0].id"); name = await ev("S.littles[0].name")
        await page.click('#sheet [data-do="go"][data-id="%s"]' % lid)
        await page.wait_for_function("document.querySelector('#sheet h2').textContent === 'Neighbours'")
        sent = [c for c in STATE['calls'] if c[1] == '/api/sleepovers'][-1][2]
        rec('asked', {'sent': sent, 'sleep': await ev("S.sleep"), 'home': await ev("S.littles.some(l => l.id === %s)" % json.dumps(lid)), 'text': await ev("ui.sheet.textContent"), 'nobutton': await ev("!document.querySelector('#sheet [data-do=\"sleep\"]')")})

        # turned down: the ask goes, the little stays
        STATE['nb']['sleep'] = None
        await ev(REFRESH); await page.wait_for_timeout(200)
        rec('declined', {'sleep': await ev("S.sleep"), 'toast': await ev(TOAST)})

        # asked again; the yes comes: it leaves the nest and the party
        await ev("closeSheet(); openSleepPick('bobadger')"); await page.click('#sheet [data-do="go"][data-id="%s"]' % lid)
        await page.wait_for_function("S.sleep && S.sleep.state === 'asked'")
        back = int(time.time() * 1000) + 3000
        STATE['nb']['sleep'] = {'id': 31, 'to': 'bobadger', 'state': 'staying', 'back': back, 'little': sent['little']}
        await ev("closeSheet()"); await ev(REFRESH); await page.wait_for_timeout(300)
        rec('away', await ev("({ state: S.sleep.state, inNest: S.littles.some(l => l.id === %s), inParty: S.party.includes(%s), kept: S.sleep.l && S.sleep.l.name, toast: %s, j: S.j.sleeps })" % (json.dumps(lid), json.dumps(lid), TOAST)))
        await ev("openNeighbours()"); await page.wait_for_timeout(200)
        rec('away sheet', await ev("ui.sheet.textContent")); await ev("closeSheet()")
        # morning: home with a picture and a friend
        await page.wait_for_timeout(3200)
        pics = await ev("S.pics.length")
        await ev(REFRESH)
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent.endsWith(' is home')", timeout=5000)
        await page.wait_for_timeout(300)
        rec('home', await ev("({ text: ui.sheet.textContent, back: S.littles.some(l => l.id === %s), sleep: S.sleep, pics: S.pics.length, pic: S.pics[S.pics.length - 1].pet.name, ls: S.pics[S.pics.length - 1].ls.map(l => l.name), met: S.littles.find(l => l.id === %s).met, keep: !!ui.sheet.querySelector('[data-do=keep]') })" % (json.dumps(lid), json.dumps(lid))))
        rec('pics before', pics)
        await page.screenshot(path=os.path.join(SHOTS, 'sleep-2-home.png'))
        await ev("closeSheet(); openLittle(%s)" % json.dumps(lid))
        rec('little sheet', await ev("ui.sheet.textContent")); await ev("closeSheet()")

        # ended early (no longer neighbours): home at once, no picture
        await ev("closeSheet(); openSleepPick('bobadger')"); await page.click('#sheet [data-do="go"][data-id="%s"]' % lid)
        await page.wait_for_function("S.sleep && S.sleep.state === 'asked'")
        STATE['nb']['sleep'] = {'id': 31, 'to': 'bobadger', 'state': 'staying', 'back': int(time.time() * 1000) + 99999999, 'little': sent['little']}
        await ev("closeSheet()"); await ev(REFRESH); await page.wait_for_timeout(200)
        STATE['nb']['sleep'] = None; n0 = await ev("S.pics.length")
        await ev(REFRESH)
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent.endsWith(' is home')", timeout=5000)
        rec('early', await ev("({ text: ui.sheet.textContent, back: S.littles.some(l => l.id === %s), pics: S.pics.length - %d })" % (json.dumps(lid), n0)))
        await ev("closeSheet()")

        # as the neighbour: an ask to have a little to stay, said yes to, and the guest in the nest
        STATE['nb']['sleepAsks'] = [{'id': 44, 'from': 'bobadger', 'little': SORREL}]
        await ev("() => { NB.told = false; nbCheck(); }")
        await page.wait_for_function("!ui.sheet.hidden && document.querySelector('#sheet h2').textContent === 'While you were away'", timeout=5000)
        rec('ask shown', await ev("ui.sheet.textContent"))
        await page.screenshot(path=os.path.join(SHOTS, 'sleep-3-ask.png'))
        await page.click('#sheet [data-do="syes"]')
        await page.wait_for_function("document.getElementById('toast').textContent.includes('staying the night')")
        rec('accepted', [c for c in STATE['calls'] if c[1] == '/api/sleepovers/accept'][-1][2])
        await ev("closeSheet()"); await page.wait_for_timeout(500)
        g = await ev("() => home.guests && home.guests[0] && { x: home.guests[0].x, y: home.guests[0].y - home.guests[0].s * 0.4 }")
        rec('guest drawn', g)
        await page.screenshot(path=os.path.join(SHOTS, 'sleep-4-guest.png'))
        await page.mouse.click(g['x'], g['y'])
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent.includes('staying the night')")
        rec('guest sheet', await ev("ui.sheet.textContent"))
        await ev("closeSheet()")

        # while the game stays open: a new ask shows in Neighbours opened from the journal, and a quiet look tells of one by a toast
        STATE['nb']['sleepAsks'] = []; STATE['nb']['guests'] = []
        await ev(REFRESH); await ev("closeSheet(); openNeighbours(true)")
        await page.wait_for_function("!!document.getElementById('nb-code')")
        STATE['nb']['sleepAsks'] = [{'id': 45, 'from': 'bobadger', 'little': SORREL}]
        await ev("closeSheet(); openNeighbours(true)")
        await page.wait_for_function("ui.sheet.textContent.includes('Asking to stay the night')", timeout=5000)
        rec('fresh in neighbours', await ev("ui.sheet.textContent"))
        await ev("closeSheet()")
        STATE['nb']['sleepAsks'] = [{'id': 45, 'from': 'bobadger', 'little': SORREL}, {'id': 46, 'from': 'bobadger', 'little': WREN}]
        await ev("() => { document.getElementById('toast').textContent = ''; return nbLook(); }")
        rec('look told', await ev(TOAST))
        await ev("() => { document.getElementById('toast').textContent = ''; return nbLook(); }")
        rec('look told once', await ev(TOAST))
        await b.close()
    R = RESULTS
    finish([
        ('older save', R['old save'] is None),
        ('choosing', R['pick']['h2'] == "A sleepover at Tuft's" and R['pick']['picks'] == 3),
        ('asked', R['asked']['sent']['to'] == 'bobadger' and R['asked']['sent']['little']['name'] == name and isinstance(R['asked']['sent']['tz'], int) and R['asked']['sleep']['state'] == 'asked' and R['asked']['home'] and "waiting for bobadger's yes" in R['asked']['text'] and R['asked']['nobutton']),
        ('turned down', R['declined']['sleep'] is None and "can't have" in R['declined']['toast']),
        ('leaves once yes', R['away']['state'] == 'away' and not R['away']['inNest'] and not R['away']['inParty'] and R['away']['kept'] == name and 'gone to stay' in R['away']['toast'] and R['away']['j'] == 1),
        ('away shown', 'is staying with bobadger' in R['away sheet'] and 'Home ' in R['away sheet']),
        ('home with a picture', R['home']['back'] and R['home']['sleep'] is None and R['home']['pics'] == R['pics before'] + 1 and R['home']['pic'] == 'Tuft' and R['home']['ls'] == [name, 'Wren'] and R['home']['keep'] and 'got to know each other' in R['home']['text']),
        ('remembers the friend', R['home']['met'] == [{'name': 'Wren', 'kind': 'gale', 'from': 'bobadger'}] and "Friends next door" in R['little sheet'] and "Wren at bobadger's" in R['little sheet']),
        ('ended early', R['early']['back'] and R['early']['pics'] == 0 and 'early' in R['early']['text']),
        ('ask to say yes to', 'bobadger asks if Sorrel can stay the night' in R['ask shown']),
        ('said yes', R['accepted'] == {'id': 44}),
        ('guest in the nest', bool(R['guest drawn'])),
        ('guest sheet', 'Sorrel is staying the night' in R['guest sheet'] and "bobadger's nest" in R['guest sheet']),
        ('where they answer', 'under Neighbours in their journal' in R['asked']['text']),
        ('fresh from the journal', 'bobadger asks if Sorrel can stay the night' in R['fresh in neighbours']),
        ('a new ask told while open', 'bobadger asks if Wren can stay the night' in R['look told'] and 'Neighbours' in R['look told'] and R['look told once'] == ''),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
