# The flower show (spec section 4.4.25) in a phone-sized headless browser: every third weekend's fair contest; each
# show's theme in turn; the blooms of every quarter to choose from, three at most, chosen and unchosen; the score
# against the theme; entering, with the blooms left where they grow; and a garden with nothing in bloom.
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
ELDER = "(name, seed, form) => ({ name, seed, xp: 99999, diet: { [form]: 3 }, marks: [], form, tricks: [], born: 1, done: 2, quests: 40 })"
CLICK = "sel => { const b = ui.sheet.querySelector(sel); if (!b || b.matches(':disabled,.locked')) return false; b.click(); return true; }"
# a Saturday whose fair is the flower show with the theme asked for
SHOW = "th => { window.fairDow = () => 6; let k = 7 * 3000 + 5; while (FAIR_CONTESTS[Math.floor(k / 7) % 3] !== 'flowers' || SHOW_IDS[Math.floor(k / 21) % SHOW_IDS.length] !== th) k += 7; window.localDay = () => k; return { contest: fairContest(), theme: showTheme() }; }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("(E) => { const mk = eval(E); closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 2; S.elders = [mk('Ember', 111, 'ember')]; afterLoad(); S.dust = 0; window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }", ELDER)
        rec('news', await ev("() => NEWS.some(n => n.v === 62 && n.title === 'The flower show')"))
        # three contests in turn, and the show's themes one a show in turn
        rec('turns', await ev("() => { window.fairDow = () => 6; const out = []; for (let w = 3000; w < 3006; w++) { window.localDay = () => w * 7 + 5; out.push(fairContest()); } return out; }"))
        rec('themes', await ev("() => { window.fairDow = () => 6; const out = []; for (let w = 3002; w < 3002 + 3 * 5; w += 3) { window.localDay = () => w * 7 + 5; out.push(showTheme()); } return out; }"))

        # nothing in bloom: the show says to grow one, and nothing can be entered
        rec('set warm', await ev(SHOW, 'warm'))
        await ev("() => { const g = ensureGarden(); g.beds = {}; g.more = {}; enterVillage(); }"); await page.wait_for_timeout(300)
        await page.click('#bar-village [data-v="fair"]')
        rec('empty', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, grow: ui.sheet.textContent.includes('Nothing is in bloom'), go: ui.sheet.querySelector('[data-do=go]').matches(':disabled,.locked') })"))
        await ev("() => closeSheet()")

        # blooms in two quarters: warm ones, a cool one, and one that glimmers
        await ev("""() => { const g = ensureGarden(); g.beds = { 0: { el: 'ember', st: 3, t: 0, w: 0, gl: true }, 1: { el: 'tide', st: 3, t: 0, w: 0, gl: false }, 2: { el: 'glow', st: 3, t: 0, w: 0, gl: false }, 3: { el: 'bloom', st: 1, t: 0, w: 0, gl: true } };
          g.more = { 1: { beds: { 0: { el: 'bloom', st: 3, t: 0, w: 0, gl: false } } } }; }""")
        await page.click('#bar-village [data-v="fair"]')
        rec('blooms', await ev("() => ({ theme: ui.sheet.textContent.includes('something warm'), n: ui.sheet.querySelectorAll('.showgrid [data-do=pick]').length, go: ui.sheet.querySelector('[data-do=go]').matches(':disabled,.locked') })"))
        # choose four: the fourth is refused; tap a chosen one to take it out
        await ev(CLICK, '.showgrid [data-k="0:1"]'); await ev(CLICK, '.showgrid [data-k="0:0"]'); await ev(CLICK, '.showgrid [data-k="0:2"]')
        await ev("() => { __toasts.length = 0; }")
        await ev(CLICK, '.showgrid [data-k="1:0"]')
        rec('four', await ev("() => ({ sel: SHOW_SEL.slice(), toast: __toasts.some(t => t.startsWith('Three blooms at most')) })"))
        await ev(CLICK, '.showslots [data-k="0:1"]'); await ev(CLICK, '.showgrid [data-k="1:0"]')
        rec('chosen', await ev("() => ({ sel: SHOW_SEL.slice(), slots: ui.sheet.querySelectorAll('.showslots .on').length, go: !ui.sheet.querySelector('[data-do=go]').matches(':disabled,.locked') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'show-1-sheet.png'))
        # the score: three warm and different, one glimmering, against three not warm
        rec('score', await ev("() => ({ warm: showScore([{ el: 'ember', gl: true }, { el: 'glow' }, { el: 'bloom' }]), cool: showScore([{ el: 'tide' }, { el: 'gale' }, { el: 'stone' }]), one: showScore([{ el: 'ember' }]) })"))
        rec('enter', await ev("(c) => { const d = S.dust, p0 = 1 + fairRivals().filter(r => r.score > showScore([{ el: 'ember', gl: true }, { el: 'glow' }, { el: 'bloom' }])).length; eval(c)('[data-do=go]'); return { place: S.fair.place, expect: p0, dust: S.dust - d, shown: S.j.shown, beds: [S.garden.beds[0].st, S.garden.beds[2].st, S.garden.more[1].beds[0].st], card: ui.sheet.textContent.includes('judges') }; }", CLICK))
        await page.screenshot(path=os.path.join(SHOTS, 'show-2-result.png'))
        rec('after', await ev("() => { closeSheet(); openFair(); return ui.sheet.textContent.includes('You came'); }"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('what\'s new tells of the flower show', R['news']),
        ('the fair\'s contests come in turn, the show every third weekend', R['turns'][:3] == R['turns'][3:] and sorted(R['turns'][:3]) == ['dressed', 'flowers', 'games']),
        ('each show has the next theme', sorted(R['themes']) == sorted(['warm', 'cool', 'cross', 'glimmer', 'lily'])),
        ('a show weekend with the theme set', R['set warm'] == {'contest': 'flowers', 'theme': 'warm'}),
        ('with nothing in bloom, the show says to grow one and cannot be entered', R['empty']['h2'] == 'The flower show' and R['empty']['grow'] and R['empty']['go']),
        ('every bloom in every quarter can be chosen, and none chosen means no entry', R['blooms']['theme'] and R['blooms']['n'] == 4 and R['blooms']['go']),
        ('three blooms at most', len(R['four']['sel']) == 3 and R['four']['toast']),
        ('a chosen bloom taps out, and another goes in', R['chosen']['sel'] == ['0:0', '0:2', '1:0'] and R['chosen']['slots'] == 3 and R['chosen']['go']),
        ('the score favours the theme, a glimmer and three different', R['score']['warm'] == 0.875 and R['score']['cool'] < 0.3 and R['score']['one'] == 0.25),
        ('entering gives the place, a rosette and its stardust, and the blooms stay', R['enter']['place'] == R['enter']['expect'] and R['enter']['dust'] == {1: 30, 2: 20, 3: 15, 4: 10}[R['enter']['expect']] and R['enter']['shown'] == 1 and R['enter']['beds'] == [3, 3, 3] and R['enter']['card']),
        ('then the fair shows the result', R['after']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
