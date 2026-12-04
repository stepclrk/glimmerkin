# The cooking pot (spec section 4.3.4) in a phone-sized headless browser: shut before the fifteenth quest, then the
# unlock sheet and the button in Feed; one recipe known; cooking it spends the berries and makes the treat; a wrong mix
# makes mush; the right mix of an unknown recipe teaches it; eating treats does their good, at once or on the next
# quest; a recipe found after a quest in its own world type; and an older save.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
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
from playwright.async_api import async_playwright
CLICK = "sel => { const b = ui.sheet.querySelector(sel); if (!b || b.matches(':disabled,.locked')) return false; b.click(); return true; }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("() => { closeSheet(); S.seen = UNLOCKS.map(u => u.id).filter(id => id !== 'pot'); S.news = NEWS_V; S.quests = 14; S.pantry = { ember: 4, tide: 4, stone: 4, bloom: 4, gale: 4, glow: 4 }; }")
        rec('shut', await ev("() => { buildTray(); return { open: potOpen(), button: !!ui.tray.querySelector('[data-pot]') }; }"))
        rec('unlock', await ev("() => { S.quests = 15; const due = takeUnlocks(); openUnlocks(due, () => {}); const t = ui.sheet.textContent; closeSheet(); return t; }"))
        # the button in Feed opens the pot, with Glowdrop jelly known
        await ev("() => { buildTray(); ui.tray.hidden = false; }")
        await page.click('#tray [data-pot]')
        rec('sheet', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, known: S.pot.known, cook: ui.sheet.querySelector('[data-do=cook]').matches(':disabled,.locked'), tray: ui.tray.hidden })"))
        # an empty pot: Cook it is greyed out and a tap says why
        rec('cook shut', await ev("() => { document.getElementById('toast').textContent = ''; const b = ui.sheet.querySelector('[data-do=cook]'); b.click(); return { toast: document.getElementById('toast').textContent, opacity: getComputedStyle(b).opacity, known: S.pot.known.length, open: !ui.sheet.hidden }; }"))
        # cook the jelly: tide, glow, glow
        for k in ['tide', 'glow', 'glow']:
            await ev(CLICK, '[data-do=pick][data-k=' + k + ']')
        rec('three in', await ev("() => ({ sel: S.pot.sel.slice(), glowLeft: ui.sheet.querySelector('[data-do=pick][data-k=glow] .rn').textContent, cook: ui.sheet.querySelector('[data-do=cook]').matches(':disabled,.locked') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'pot-1.png'))
        await ev(CLICK, '[data-do=cook]')
        rec('jelly', await ev("() => ({ treats: S.pot.treats.jelly, tide: S.pantry.tide, glow: S.pantry.glow, note: ui.sheet.querySelector('.note').textContent })"))
        # a wrong mix makes mush
        for k in ['ember', 'tide', 'stone']:
            await ev(CLICK, '[data-do=pick][data-k=' + k + ']')
        await ev(CLICK, '[data-do=cook]')
        rec('mush', await ev("() => ({ mush: S.pot.treats.mush, ember: S.pantry.ember, note: ui.sheet.querySelector('.note').textContent })"))
        # the right mix of a recipe not yet known teaches it: Pebble pie
        for k in ['stone', 'stone', 'ember']:
            await ev(CLICK, '[data-do=pick][data-k=' + k + ']')
        await ev(CLICK, '[data-do=cook]')
        rec('learnt', await ev("() => ({ known: S.pot.known.slice(), pie: S.pot.treats.pie, note: ui.sheet.querySelector('.note').textContent })"))
        # a pick can be taken back out, and Empty it clears the pot
        await ev(CLICK, '[data-do=pick][data-k=bloom]'); await ev(CLICK, '[data-do=pick][data-k=gale]')
        await ev(CLICK, '[data-do=un][data-i="0"]')
        rec('un', await ev("() => S.pot.sel.slice()"))
        await ev(CLICK, '[data-do=empty]')
        rec('empty', await ev("() => S.pot.sel.length"))
        await page.screenshot(path=os.path.join(SHOTS, 'pot-2.png'))
        # eating: jelly fills Joy at once; mush adds 5; pie waits for the next quest
        await ev("() => { S.pet.joy = 20; }")
        await ev(CLICK, '[data-do=eat][data-id=jelly]')
        rec('ate jelly', await ev("() => ({ joy: Math.round(S.pet.joy), left: S.pot.treats.jelly })"))
        await ev("() => { S.pet.joy = 20; }")
        await ev(CLICK, '[data-do=eat][data-id=mush]')
        rec('ate mush', await ev("() => Math.round(S.pet.joy)"))
        await ev(CLICK, '[data-do=eat][data-id=pie]')
        await ev("() => { S.pot.treats.crumble = 1; S.pot.known.push('crumble'); openPot(); }")
        await ev(CLICK, '[data-do=eat][data-id=crumble]')
        rec('next', await ev("() => Object.assign({}, S.pot.next)"))
        # the next quest: every little carries one more spark, and 15 more stardust comes home
        rec('quest', await ev("""() => { closeSheet(); S.pet.rest = 100; S.pet.joy = 0; S.party = S.littles.slice(0, 2).map(l => l.id); const base = partyLittles().map(l => maxSparks(l));
          startQuest({ seed: 77, biome: 'emberfall', size: 'nook', name: 'Test' }); const sp = Q.lits.map(f => f.sp), ex = Q.lits.map(f => f.max - (f.max - base[Q.lits.indexOf(f)]));
          return { base, sp, next: Object.assign({}, S.pot.next) }; }"""))
        rec('home', await ev("() => { const d0 = S.dust; Q.loot.dust = 0; Q.lits.forEach(f => { f.sp = 0; }); finishQuest(true); return { text: ui.sheet.textContent.includes('Pebble pie: 15 more stardust home.') }; }"))
        # a recipe found after a quest in its own world type
        rec('found', await ev("""() => { closeSheet(); const r0 = Math.random; Math.random = () => 0.01; S.pet.rest = 100; startQuest({ seed: 91, biome: 'tidehollow', size: 'nook', name: 'Test' }); Q.lits.forEach(f => { f.sp = 0; }); finishQuest(true); Math.random = r0;
          return { known: S.pot.known.includes('tart'), line: ui.sheet.textContent.includes('You found a recipe: Tideplum tart') }; }"""))
        rec('older save', await ev("() => { closeSheet(); delete S.pot; afterLoad(); const a = S.pot; ensurePot(); return { before: a, after: S.pot.known }; }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('the pot is shut before the fifteenth quest', R['shut'] == {'open': False, 'button': False}),
        ('the unlock sheet tells of the pot', 'The cooking pot' in R['unlock']),
        ('Feed has a Cooking pot button that opens it, with Glowdrop jelly known', R['sheet']['h2'] == 'The cooking pot' and R['sheet']['known'] == ['jelly'] and R['sheet']['cook'] and R['sheet']['tray']),
        ('Cook it is greyed out until three are in, and a tap says why', R['cook shut']['toast'] == 'Put three berries in the pot first. 3 more to go.' and float(R['cook shut']['opacity']) < 0.6 and R['cook shut']['open']),
        ('three berries go in, counted against the pantry', R['three in']['sel'] == ['tide', 'glow', 'glow'] and R['three in']['glowLeft'] == '×2' and not R['three in']['cook']),
        ('cooking a known recipe spends its berries and makes the treat', R['jelly']['treats'] == 1 and R['jelly']['tide'] == 3 and R['jelly']['glow'] == 2 and 'Glowdrop jelly is ready' in R['jelly']['note']),
        ('a wrong mix makes mush, and spends the berries', R['mush']['mush'] == 1 and R['mush']['ember'] == 3 and 'mush' in R['mush']['note']),
        ('the right mix of an unknown recipe teaches it', 'pie' in R['learnt']['known'] and R['learnt']['pie'] == 1 and 'A new recipe!' in R['learnt']['note']),
        ('a berry can be taken out, and the pot emptied', R['un'] == ['gale'] and R['empty'] == 0),
        ('jelly fills Joy to the top at once', R['ate jelly'] == {'joy': 100, 'left': 0}),
        ('mush still adds a little Joy', R['ate mush'] == 25),
        ('crumble and pie wait for the next quest', R['next'] == {'spark': 1, 'dust': 15}),
        ('on the next quest every little carries one more spark', all(s == b + 1 for s, b in zip(R['quest']['sp'], R['quest']['base'])) and R['quest']['next'] == {'spark': 0, 'dust': 0}),
        ('and the pie brings 15 more stardust home', R['home']['text']),
        ('a recipe is found after a quest in its world type', R['found'] == {'known': True, 'line': True}),
        ('an older save loads', R['older save']['before'] is None and R['older save']['after'] == ['jelly']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
