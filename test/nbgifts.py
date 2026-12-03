# Gifts worth sending (spec 4.4.29) in a phone-sized headless browser, against a stand-in for the server's neighbour
# routes: the gift picker's tabs (berries, seeds, spares, pictures), what a neighbour's board asks for marked, a seed, a
# spare and a picture sent and taken away (a picture only copied, one of each spare always kept), today's open requests
# told to the server, and gifts opened: one filling a request outright, the others going where such things go.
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
PIC = {'at': 1764000000000, 'h': 10, 's': 'winter', 'z': False, 'pet': TUFT, 'ls': [{'kind': 'gale', 'seed': 8, 'name': 'Wren', 'grown': 1}]}
STATE = {}
def reset():
    STATE.clear(); STATE.update({'save': None, 'rev': 0, 'calls': [], 'sent': [],
        'nb': {'code': 'KM7Q-3XPA', 'max': 24, 'asks': [], 'gifts': [], 'news': [], 'sleep': None, 'sleepAsks': [], 'guests': [],
               'neighbours': [{'username': 'bobadger', 'creature': 'Tuft', 'form': 'Mythic', 'mutual': True, 'gifted': False, 'marked': None, 'pet': TUFT, 'wants': ['seed:bloom', 'tool:key']}]}})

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
        if path == '/api/neighbours/wants': return await reply(route, 200, {'wants': body.get('wants')})
        if path == '/api/gifts':
            STATE['sent'].append(body); nb['neighbours'][0]['gifted'] = True
            return await reply(route, 200, nb)
        if path == '/api/gifts/open':
            g = nb['gifts']; nb['gifts'] = []
            return await reply(route, 200, {'gifts': g})
        return await reply(route, 404, {'error': 'not_found', 'message': 'There is nothing at this address.'})
    if url.startswith(SITE + '/play'): return await route.fulfill(status=200, content_type='text/html; charset=utf-8', body=GAME)
    if url.startswith(SITE): return await route.fulfill(status=404, body='')
    return await route.abort()

REFRESH = "() => nbAsk('GET', '/api/neighbours')"
GIFTABLE = "() => { const g = NB.data.neighbours[0]; g.gifted = false; }"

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
        await ev("() => { closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; DROP.CHANCE = 0; afterLoad(); ensureGarden().seeds = { bloom: 2, tide: 1 }; S.tools.key = 3; S.tools.lantern = 1; S.charms.clover = 2; S.pantry.glow = 4; S.pics = []; takePicture(false); save(); }")
        await page.wait_for_timeout(2200); await ev("closeSheet()")
        rec('news', await ev("() => NEWS.some(n => n.v === 77 && n.hosted)"))

        # today's open requests go to the server, only those a neighbour could give
        await ev("() => { const day = localDay(); S.req = { day, list: [{ k: 'berry', el: 'tide', n: 5, who: 'Wren', why: 'for jam', fav: 1 }, { k: 'dust', n: 30, who: 'The wandering trader', why: 'for the lamp fund', fav: 1 }, { k: 'seeds', el: 'glow', n: 3, who: 'Ember, the elder', why: 'for a window box', fav: 1 }], done: [false, false, false] }; NB.wants = null; nbPostWants(); }")
        await page.wait_for_timeout(400)
        rec('wants', [c[2] for c in STATE['calls'] if c[1] == '/api/neighbours/wants'][-1])

        # the picker: four tabs, what their board asks for marked
        await ev(REFRESH); await page.wait_for_timeout(200)
        await ev("() => openGiftPick('bobadger', 'seed')")
        rec('seeds tab', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, tabs: [...ui.sheet.querySelectorAll('[data-do=tab]')].map(b => b.textContent), picks: [...ui.sheet.querySelectorAll('[data-do=send]')].map(b => b.dataset.k), helps: ui.sheet.textContent.includes('Helps their board'), asked: ui.sheet.textContent.includes('asks for') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbgifts-1-seeds.png'))
        await page.click('[data-do=send][data-k="seed:bloom"]'); await page.wait_for_timeout(400)
        rec('seed sent', await ev("() => ({ left: ensureGarden().seeds.bloom, sent: S.j.sent || 0 })"))

        await ev(GIFTABLE); await ev("() => openGiftPick('bobadger', 'spare')")
        rec('spares tab', await ev("() => [...ui.sheet.querySelectorAll('[data-do=send]')].map(b => b.dataset.k)"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbgifts-2-spares.png'))
        await page.click('[data-do=send][data-k="tool:key"]'); await page.wait_for_timeout(400)
        rec('spare sent', await ev("() => S.tools.key"))

        await ev(GIFTABLE); await ev("() => openGiftPick('bobadger', 'pic')")
        await page.screenshot(path=os.path.join(SHOTS, 'nbgifts-3-pictures.png'))
        await page.click('[data-do=send][data-k="pic"]'); await page.wait_for_timeout(400)
        rec('pic sent', await ev("() => S.pics.length"))
        rec('sent', [(x['item'], sorted((x.get('data') or {}).keys())) for x in STATE['sent']])

        # nothing to give: a plain line
        await ev(GIFTABLE); await ev("() => { S.charms = {}; S.tools = {}; openGiftPick('bobadger', 'spare'); }")
        rec('no spares', await ev("() => ui.sheet.textContent.includes('You have no spares')"))
        await ev("closeSheet()")

        # opening: a Tide berry fills Wren's request, the rest go where they go
        before = await ev("() => ({ favours: S.favours, tide: S.pantry.tide || 0, pics: S.pics.length, ring: S.charms.ring || 0, ember: ensureGarden().seeds.ember || 0 })")
        STATE['nb']['gifts'] = [{'id': 1, 'from': 'bobadger', 'item': 'tide'}, {'id': 2, 'from': 'bobadger', 'item': 'seed:ember'}, {'id': 3, 'from': 'cyowl', 'item': 'charm:ring'}, {'id': 4, 'from': 'cyowl', 'item': 'pic', 'data': PIC}]
        await ev(REFRESH); await ev("() => openGifts()")
        rec('gift icons', await ev("() => [...ui.sheet.querySelectorAll('.loot canvas')].map(c => c.dataset.ic)"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbgifts-4-open.png'))
        await page.click('[data-do=open]'); await page.wait_for_timeout(500)
        rec('opened', await ev("(b) => ({ favours: S.favours - b.favours, done: S.req.done.slice(), tide: (S.pantry.tide || 0) - b.tide, ember: ensureGarden().seeds.ember - b.ember, ring: S.charms.ring - b.ring, pics: S.pics.length - b.pics, from: S.pics[S.pics.length - 1].from, toast: " + TOAST + " })", before))
        await ev("() => { openPic(S.pics.length - 1); }")
        rec('pic sheet', await ev("() => ui.sheet.textContent.includes('Sent by cyowl')"))
        await page.screenshot(path=os.path.join(SHOTS, 'nbgifts-5-picture.png'))
        rec('wants after', [c[2] for c in STATE['calls'] if c[1] == '/api/neighbours/wants'][-1])
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('what\'s new tells of gifts worth sending, on the hosted game', R['news']),
        ('today\'s open requests are told to the server, only what a neighbour could give', R['wants'] == {'wants': ['tide', 'seed:glow']}),
        ('the picker has four tabs and marks what their board asks for', R['seeds tab']['tabs'] == ['Berries', 'Seeds', 'Spares', 'Pictures'] and sorted(R['seeds tab']['picks']) == ['seed:bloom', 'seed:tide']),
        ('their board\'s ask is named and marked', R['seeds tab']['helps'] and R['seeds tab']['asked']),
        ('a seed leaves the garden\'s seeds', R['seed sent']['left'] == 1 and R['seed sent']['sent'] == 1),
        ('spares only beyond one of each', sorted(R['spares tab']) == ['charm:clover', 'tool:key']),
        ('a spare leaves, one is kept', R['spare sent'] == 2),
        ('a picture is copied, not taken', R['pic sent'] == 1),
        ('what was sent: a seed, a spare, a picture with its drawing', [x[0] for x in R['sent']] == ['seed:bloom', 'tool:key', 'pic'] and R['sent'][2][1] == ['at', 'h', 'ls', 'pet', 's', 'z']),
        ('nothing to give says so', R['no spares']),
        ('each gift shows what it is', R['gift icons'] == ['berry:tide', 'flower:ember', 'thing:charm:ring', 'present']),
        ('a gift fills a matching request outright, with its favour', R['opened']['favours'] == 1 and R['opened']['done'] == [True, False, False] and R['opened']['tide'] == 0 and 'just what Wren asked for' in R['opened']['toast']),
        ('the rest go where such things go', R['opened']['ember'] == 1 and R['opened']['ring'] == 1 and R['opened']['pics'] == 1 and R['opened']['from'] == 'cyowl'),
        ('a picture from a neighbour says who sent it', R['pic sheet']),
        ('a filled request is no longer asked for', R['wants after'] == {'wants': ['seed:glow']}),
        ('no script errors', not errs),
    ])

asyncio.run(main())
