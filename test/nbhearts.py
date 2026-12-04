# Neighbour hearts (spec 4.4.29) in a phone-sized headless browser, against a stand-in for the server's neighbour
# routes: the hearts and days to the next on each neighbour's row and on a visit, sleepovers shut below two hearts
# (greyed out, and a tap says why),
# going up a level told once, the neighbour's neckerchief at four, worn and drawn, and an older save.
import os, pathlib, tempfile, json, asyncio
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
NEST = {'pet': TUFT, 'littles': [{'name': 'Wren', 'kind': 'gale', 'seed': 8, 'xp': 3}], 'gen': 1, 'quests': 12}
STATE = {}
def nbr(u, days, hearts):
    return {'username': u, 'creature': 'Tuft', 'form': 'Mythic', 'mutual': True, 'gifted': False, 'marked': None, 'pet': TUFT, 'wants': [], 'days': days, 'hearts': hearts}
def reset():
    STATE.clear(); STATE.update({'save': None, 'rev': 0,
        'nb': {'code': 'KM7Q-3XPA', 'max': 24, 'asks': [], 'gifts': [], 'news': [], 'sleep': None, 'sleepAsks': [], 'guests': [],
               'neighbours': [nbr('bobadger', 2, 1), nbr('cyowl', 12, 3)]}})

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
        if path == '/api/neighbours/wants': return await reply(route, 200, {'wants': []})
        if path == '/api/neighbours/nest': return await reply(route, 200, {'username': 'bobadger', 'nest': NEST})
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
        await ev("() => { closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; const r = RNG(5); while (S.littles.length < 2) S.littles.push(newLittle(['tide', 'ember'][S.littles.length], r)); DROP.CHANCE = 0; afterLoad(); save(); }")
        await page.wait_for_timeout(2200); await ev("closeSheet()")
        rec('old save', await ev("() => { delete S.nbh; afterLoad(); return S.nbh; }"))
        rec('news', await ev("() => NEWS.some(n => n.v === 78 && n.hosted && n.title === 'Neighbour hearts')"))

        # first sight: kept quietly, no toast
        await ev("() => { S.nbh = {}; document.getElementById('toast').textContent = ''; }")
        await ev(REFRESH); await page.wait_for_timeout(200)
        rec('first', await ev("() => ({ nbh: Object.assign({}, S.nbh), toast: " + TOAST + " })"))

        # the sheet: hearts and days to go, a sleepover shut below two hearts
        await ev("() => openNeighbours()"); await page.wait_for_timeout(200)
        rec('rows', await ev("() => ({ text: ui.sheet.textContent, sleep: [...ui.sheet.querySelectorAll('[data-do=sleep]:not(.locked)')].map(b => b.dataset.u), shut: [...ui.sheet.querySelectorAll('button.locked')].map(b => b.textContent), grey: [...ui.sheet.querySelectorAll('button.locked')].map(b => getComputedStyle(b).opacity) })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbhearts-1-sheet.png'))
        # tapping the shut one says why, and nothing opens
        await ev("document.querySelector('#sheet button.locked[data-do=sleep]').scrollIntoView({block: 'center'})")   # force skips scrolling
        await page.click('#sheet button.locked[data-do=sleep]', force=True)   # aria-disabled: Playwright would wait for it to be enabled
        await page.wait_for_function("document.getElementById('toast').textContent.startsWith('Sleepovers open')")
        await page.screenshot(path=os.path.join(SHOTS, 'nbhearts-1b-shut-tap.png'))
        rec('shut tap', await ev("() => ({ toast: " + TOAST + ", h2: ui.sheet.querySelector('h2').textContent })"))

        # a visit shows them too
        await ev("() => nbVisit('bobadger')"); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent === 'Tuft\\'s nest'")
        rec('visit', await ev("() => ui.sheet.textContent.includes('New neighbours') && ui.sheet.textContent.includes('1 more day to good neighbours')"))
        await ev("closeSheet()")

        # up a level: told once, and a sleepover opens
        STATE['nb']['neighbours'][0].update({'days': 3, 'hearts': 2})
        await ev(REFRESH); await page.wait_for_timeout(200)
        rec('up', await ev("() => ({ toast: " + TOAST + ", nbh: S.nbh.bobadger })"))
        await ev("() => { document.getElementById('toast').textContent = ''; }"); await ev(REFRESH); await page.wait_for_timeout(200)
        rec('once', await ev(TOAST))
        await ev("() => openNeighbours()"); await page.wait_for_timeout(200)
        rec('open now', await ev("() => [...ui.sheet.querySelectorAll('[data-do=sleep]')].map(b => b.dataset.u)"))
        await ev("closeSheet()")

        # four hearts: best neighbours and the neckerchief, worn and drawn
        STATE['nb']['neighbours'][1].update({'days': 25, 'hearts': 4})
        await ev(REFRESH); await page.wait_for_timeout(200)
        rec('best', await ev("() => ({ toast: " + TOAST + ", owned: wearOwned('kerchief'), where: wearWhere('kerchief'), things: !!S.j.things['wear:kerchief'] })"))
        await ev("() => { S.pet.wear = { neck: 'kerchief' }; closeSheet(); }"); await page.wait_for_timeout(500)
        await page.screenshot(path=os.path.join(SHOTS, 'nbhearts-2-kerchief.png'))
        await ev("() => openWardrobe()"); await page.wait_for_timeout(200)
        rec('wardrobe', await ev("() => ui.sheet.textContent.includes('Neighbour\\'s neckerchief')"))
        await ev("closeSheet()")

        # an older server with no hearts: nothing shown, sleepovers as before
        await ev("() => { NB.data.neighbours.forEach(n => { delete n.hearts; delete n.days; }); openNeighbours(); }"); await page.wait_for_timeout(200)
        rec('older server', await ev("() => ({ hearts: ui.sheet.textContent.includes('♥'), sleep: ui.sheet.querySelectorAll('[data-do=sleep]').length })"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('an older save loads with no hearts told', R['old save'] == {}),
        ('what\'s new tells of hearts, on the hosted game', R['news']),
        ('hearts first seen are kept quietly', R['first']['nbh'] == {'bobadger': 1, 'cyowl': 3} and 'neighbours now' not in R['first']['toast']),
        ('each row shows its hearts and the days to the next', 'New neighbours · 1 more day to good neighbours' in R['rows']['text'] and 'Great neighbours · 13 more days to best neighbours' in R['rows']['text']),
        ('a sleepover is shut below two hearts', R['rows']['sleep'] == ['cyowl'] and 'Sleepovers at 2 hearts' in R['rows']['shut']),
        ('the shut sleepover is greyed out', R['rows']['grey'] and all(float(o) < 0.6 for o in R['rows']['grey'])),
        ('tapping it says why, and how far off', R['shut tap']['toast'] == 'Sleepovers open at 2 hearts. 1 more day of visits or gifts with bobadger gets you there.' and R['shut tap']['h2'] == 'Neighbours'),
        ('a visit shows the hearts', R['visit']),
        ('going up a level is told, with the sleepover', 'You and bobadger are good neighbours now. A little can go for a sleepover.' in R['up']['toast'] and R['up']['nbh'] == 2),
        ('and told once', 'good neighbours now' not in R['once']),
        ('two hearts open a sleepover', sorted(R['open now']) == ['bobadger', 'cyowl']),
        ('four hearts: best neighbours and the neckerchief', 'best neighbours now' in R['best']['toast'] and 'neckerchief is in the wardrobe' in R['best']['toast'] and R['best']['owned'] and R['best']['things'] and 'four hearts' in R['best']['where']),
        ('the neckerchief is in the wardrobe', R['wardrobe']),
        ('an older server shows no hearts and shuts nothing', not R['older server']['hearts'] and R['older server']['sleep'] == 2),
        ('no script errors', not errs),
    ])

asyncio.run(main())
