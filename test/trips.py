# Expeditions (spec section 4.4.35) in a phone-sized headless browser: nothing before the ninth quest, then the unlock
# sheet and a tile in Where to?; choosing littles, a world type and a length; one little always staying home; leaving the
# nest and the party; two out at most; calling one home early with nothing; coming home when the time is up, only while
# the nest is in view with nothing open, with berries, stardust and experience; the same finds whenever worked out; the
# journal; an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4435; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright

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
        await ev("""() => { closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'trips'); S.news = NEWS_V;
          S.j.biomes = { emberfall: 2, tidehollow: 1 }; while (S.littles.length < 4) S.littles.push(newLittle(['ember', 'tide', 'stone', 'bloom'][S.littles.length], RNG(S.littles.length + 9)));
          S.littles[0].kind = 'ember'; delete S.littles[0].kind2; S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        rec('before', await ev("() => { S.quests = 8; openQuestSheet(); const t = !!ui.sheet.querySelector('[data-do=\"trips\"]'); closeSheet(); return { open: tripsOpen(), tile: t }; }"))
        rec('unlock', await ev("() => { S.quests = 9; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))

        await ev("() => openQuestSheet()")
        rec('tile', await ev("() => ui.sheet.querySelector('[data-do=\"trips\"]').textContent"))
        await page.click('[data-do="trips"]')
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2').textContent === 'Expeditions'")
        rec('sheet', await ev("() => ({ t: ui.sheet.textContent, worlds: [...ui.sheet.querySelectorAll('[data-do=\"to\"]')].map(e => e.dataset.b), send: ui.sheet.querySelector('[data-do=\"send\"]').classList.contains('locked') })"))
        # pick the party's first little and one more, Emberfall, long
        ids = await ev("() => [S.littles[0].id, S.littles[2].id]")
        for i in ids:
            await page.click('[data-do="pick"][data-id="' + i + '"]')
        await page.click('[data-do="pick"][data-id="' + (await ev("() => S.littles[3].id")) + '"]')   # a third is refused
        await page.click('[data-do="to"][data-b="emberfall"]')
        await page.click('[data-do="len"][data-k="long"]')
        await page.screenshot(path=os.path.join(SHOTS, 'trips-1.png'))
        rec('picked', await ev("() => ({ ids: tripDraft.ids.slice(), told: __toasts.some(t => t.startsWith('Up to 2 littles')), line: ui.sheet.textContent.includes('Eight hours away: a pile of Emberberries') })"))
        await page.click('[data-do="send"]')
        await page.wait_for_timeout(300)
        rec('sent', await ev("ids => ({ n: S.trips.length, littles: S.littles.length, party: S.party.slice(), gone: ids.every(id => !S.littles.some(l => l.id === id)), hours: Math.round((S.trips[0].back - S.trips[0].at) / 3600e3), out: ui.sheet.textContent.includes('Exploring Emberfall') })", ids))
        # a second, short one: the last little cannot go, so only one more can be picked
        await ev("() => { tripDraft.ids = [S.littles[0].id]; tripDraft.len = 'short'; tripDraft.biome = 'tidehollow'; tripSend(); openTrips(); }")
        rec('two out', await ev("() => ({ n: S.trips.length, littles: S.littles.length, full: ui.sheet.textContent.includes('Two expeditions are out') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'trips-2.png'))
        # called home early: back with nothing
        await ev("() => { window.__p0 = JSON.stringify(S.pantry); window.__d0 = S.dust; }")
        await page.click('[data-do="early"][data-i="1"]')
        await page.wait_for_timeout(300)
        rec('early', await ev("() => ({ n: S.trips.length, littles: S.littles.length, same: JSON.stringify(S.pantry) === __p0 && S.dust === __d0, told: __toasts.some(t => t.includes('home early')) })"))
        # time up: nothing happens while a sheet is open; home once the nest is clear
        await ev("() => { S.trips[0].back = Date.now() - 1000; window.__f = tripFinds(S.trips[0]); window.__x0 = S.trips[0].ls.map(l => l.xp || 0); window.__e0 = S.pantry.ember || 0; }")
        await page.wait_for_timeout(4000)
        rec('waits', await ev("() => S.trips.length"))
        await ev("() => closeSheet()")
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('h2') && ui.sheet.querySelector('h2').textContent === 'Home from Emberfall'", timeout=10000)
        await page.screenshot(path=os.path.join(SHOTS, 'trips-3.png'))
        rec('home', await ev("ids => ({ n: S.trips.length, back: ids.every(id => S.littles.some(l => l.id === id)), berries: (S.pantry.ember || 0) - __e0, f: __f, dust: S.dust - __d0, xp: ids.map(id => S.littles.find(l => l.id === id).xp || 0).map((x, i) => x - __x0[i]), count: S.j.trips })", ids))
        rec('journal', await ev("() => { closeSheet(); openJournal('pictures'); return ui.sheet.textContent; }"))
        rec('older save', await ev("() => { closeSheet(); delete S.trips; afterLoad(); return S.trips; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    f = R['home']['f']
    finish([
        ('no expeditions before the ninth quest', R['before'] == {'open': False, 'tile': False}),
        ('the unlock sheet tells of expeditions', 'Expeditions' in R['unlock']),
        ('the tile invites a first expedition', 'Send littles exploring' in R['tile']),
        ('only world types visited are offered, and Send waits for a little', R['sheet']['worlds'] == ['emberfall', 'tidehollow'] and R['sheet']['send']),
        ('up to two littles, a third refused with a reason', len(R['picked']['ids']) == 2 and R['picked']['told']),
        ('the sheet says what a long one to Emberfall brings', R['picked']['line']),
        ('sent: out of the nest and the party, for eight hours', R['sent']['n'] == 1 and R['sent']['littles'] == 2 and R['sent']['gone'] and not any(i in R['sent']['party'] for i in ids_sent(R)) and R['sent']['hours'] == 8 and R['sent']['out']),
        ('two out at most, and one little always stays', R['two out']['n'] == 2 and R['two out']['littles'] == 1 and R['two out']['full']),
        ('called home early, back with nothing', R['early']['n'] == 1 and R['early']['littles'] == 2 and R['early']['same'] and R['early']['told']),
        ('a finished one waits while a sheet is open', R['waits'] == 1),
        ('home with the littles, the berries and stardust worked out for it', R['home']['n'] == 0 and R['home']['back'] and R['home']['berries'] == f['berries'] and R['home']['dust'] >= f['dust'] and f['dust'] == 50),
        ('an Ember little finds more Emberberries', f['berries'] >= 2 * 5 + 2),
        ('each little gains experience', R['home']['xp'] == [10, 10]),
        ('the journal counts it', '1 expedition home safe' in R['journal'] and R['home']['count'] == 1),
        ('an older save loads', R['older save'] == []),
        ('no script errors', not errs),
    ])

def ids_sent(R):
    return R['picked']['ids']

asyncio.run(main())
