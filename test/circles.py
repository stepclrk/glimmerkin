# Drives the circles after circle one in a phone-sized headless browser: circle two opening once circle one is done,
# its ten forms in the compass, learning one with its own two things, wearing it, keeping it over a reload, finishing
# circle two and circle three opening, and the hall with a section for each circle.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4242; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright


SETUP = """() => {
  closeSheet(); S.quests = 40; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.gen = 1; S.elders = []; S.heir = null; S.formAt = {};
  S.crest = { at: Date.now() - 864e5, by: 'Moss', form: 'glow', told: true }; S.circles = [{ at: Date.now() - 3600e3, by: 'Moss', form: 'hearth', told: true }];
  S.pet.asleep = false; S.pet.rest = 100; S.pet.nine = true; S.pet.xp = petNeed(9) + 5; S.pet.form = 'tide'; S.pet.forms = CIRCLE_ONE.slice(); S.pet.form = 'tide'; S.pet.since = shiftMark();
  scene = 'home'; setSceneUI(); rebuildHome(); updateHud();
  const cs = circlesOpen(), c = cs[1];
  return { open: cs.length, n: c.n, name: c.name, ids: c.forms, names: c.forms.map(f => FORMS[f].name), now: circleNow().n };
}"""
SHEET = "document.querySelector('#sheet').hidden ? '' : document.querySelector('#sheet').textContent"
# gives a form's two things, as play would: berries eaten, visits made, or the quests, trials and games it counts
GIVE = """(id) => { for (const h of FORMS[id].how) {
  if (h.k === 'berries') { S.pet.ate = S.pet.ate || {}; S.pet.ate[h.el] = (S.pet.ate[h.el] || 0) + h.n; }
  else if (h.k === 'visits') { const w = formWorld(h.el).id, V = formVisits(); V[w] = (V[w] || 0) + h.n; }
  else if (h.k === 'trials') { S.j.trials = S.j.trials || { won: 0, kinds: {} }; S.j.trials.won = (S.j.trials.won || 0) + h.n; }
  else if (h.k === 'games') { S.j.games = S.j.games || {}; const g = S.j.games.berryswap || (S.j.games.berryswap = { n: 0, best: 0 }); g.n += h.n; }
  else S.j[LEVER_KEY[h.k]] += h.n; } }"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'fonts.g' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_timeout(800)
        ev = page.evaluate
        s = rec('set up', await ev(SETUP))
        # the compass is on circle two, with its ten forms and what each needs
        await ev("openCompass()"); await page.wait_for_timeout(300)
        rec('compass', await ev("(n) => { const t = " + SHEET + "; return { head: t.includes('Mythic forms · circle two'), of10: t.includes('0 of the 10 forms in circle two, the ' + n + ' circle'), own: t.includes('two things of its own'), listed: [...document.querySelectorAll('#sheet .list .card strong')].map(e => e.firstChild.textContent) }; }", s['name']))
        await page.screenshot(path=SHOTS + '/r1_compass_circle_two.png')
        await ev("closeSheet()")
        # one form's two things teach it
        target = s['ids'][3]
        rec('before', await ev("(id) => ({ ready: shiftReady(), part: shiftProgress(id).part })", target))
        await ev(GIVE, target)
        rec('after', await ev("(id) => { const r = shiftReady(); return { ok: shiftProgress(id).ok, ready: r && r.el, gen: !!(r && FORMS[r.el].how) }; }", target))
        learnt = (await ev("shiftReady().el"))
        await ev("window.__dust = S.dust; tellShift()"); await page.wait_for_timeout(200)
        rec('sheet', await ev("(id) => { const t = " + SHEET + "; return { named: t.includes('has learnt the ' + FORMS[id].name + ', with ' + FORMS[id].text), isNew: t.includes('It is new to the family'), dust: S.dust - window.__dust }; }", learnt))
        await page.locator('#sheet [data-do="wear"]').click(); await page.wait_for_timeout(800)
        rec('worn', await ev("(id) => ({ form: S.pet.form, gen: !!home.look.gen, hue: home.look.hue === FORMS[id].look.h1, tag: document.getElementById('stage-tag').textContent.includes(FORMS[id].name) })", learnt))
        await page.screenshot(path=SHOTS + '/r2_generated_form.png')
        # it keeps its form, and the circle its name, over a reload
        await ev("save()"); await page.goto(PAGE); await page.wait_for_timeout(1000)
        rec('reload', await ev("(id) => ({ form: S.pet.form, name: FORMS[id] && FORMS[id].name, gen: !!(home.look && home.look.gen), circle: circleNow().name, learnt: formsOf(S.pet).includes(id) })", learnt))
        # Where to? marks a world whose visits a form still needs
        rec('portal', await ev("""(() => { const f = shiftLeft().find(f => f.needs && f.needs.some(h => h.k === 'visits' && h.got < h.n)); if (!f) return 'none';
          const h = f.needs.find(h => h.k === 'visits'); return portalFormLine(formWorld(h.el).id).includes('Learning the ' + FORMS[f.el].name); })()"""))
        # circle two complete: the gift, and circle three opens
        await ev("""(() => { closeSheet(); const ids = circlesOpen()[1].forms; S.elders = [{ name: 'Fern', seed: 7, xp: 99999, diet: {}, marks: [], form: ids[0], forms: ids.slice(), tricks: {}, born: Date.now() - 9e9, done: Date.now() - 5e9, quests: 30 }]; S.gen = 2; window.__dust = S.dust; })()""")
        rec('complete', await ev("({ checked: checkCircle(), circles: S.circles.length, dust: S.dust - window.__dust, open: circlesOpen().length, now: circleNow().n, three: circleNow().name })"))
        await ev("tellCircle()"); await page.wait_for_timeout(200)
        rec('moment', await ev("(n) => { const t = " + SHEET + "; return { done: t.includes('Circle two is complete'), opened: t.includes('Circle three has opened: the ' + n + ' circle'), cells: document.querySelectorAll('#sheet .cell').length }; }", (await ev("circleNow().name"))))
        await page.screenshot(path=SHOTS + '/r3_circle_two_complete.png')
        await ev("closeSheet()")
        rec('once', await ev("({ again: checkCircle(), tell: tellCircle() })"))
        # the hall has a section for each circle, newest first
        await ev("openHall()"); await page.wait_for_timeout(300)
        rec('hall', await ev("({ heads: [...document.querySelectorAll('#sheet h3')].map(e => e.textContent), frames: document.querySelectorAll('#sheet .cell.hall').length })"))
        await page.screenshot(path=SHOTS + '/r4_hall_circles.png')
        await ev("closeSheet()")
        # the same nest always builds the same circles
        rec('same', await ev("(names) => JSON.stringify(genCircles(S.nestSeed !== undefined ? S.nestSeed : S.pet.seed, 2)[0].forms.map(f => f.name)) === JSON.stringify(names)", s['names']))
        # an older save starts counting trials and games now
        rec('older save', await ev("(() => { delete S.pet.since.q.qTrials; delete S.pet.since.q.qGames; afterLoad(); return S.pet.since.q.qTrials === leverNow('qTrials') && S.pet.since.q.qGames === leverNow('qGames'); })()"))
        rec('news', await ev("NEWS.some(n => n.v === 97)"))
        await b.close()
    R = RESULTS
    s, cp = R['set up'], R['compass']
    finish([
        ('circle two open after circle one', s['open'] == 2 and s['n'] == 2 and s['now'] == 2 and len(s['ids']) == 10 and len(set(s['names'])) == 10 and s['name']),
        ('compass on circle two', cp['head'] and cp['of10'] and cp['own'] and sorted(cp['listed']) == sorted(s['names'])),
        ('not ready before', R['before']['ready'] is None and R['before']['part'] == 0),
        ('ready with its two things', R['after']['ok'] and R['after']['gen']),
        ('the new form sheet', R['sheet']['named'] and R['sheet']['isNew'] and R['sheet']['dust'] == 40),
        ('worn and drawn', R['worn']['form'] == learnt and R['worn']['gen'] and R['worn']['hue'] and R['worn']['tag']),
        ('kept over a reload', R['reload']['form'] == learnt and R['reload']['gen'] and R['reload']['learnt'] and R['reload']['circle'] == s['name']),
        ('Where to? marks the visits', R['portal'] in (True, 'none')),
        ('circle two complete', R['complete']['checked'] and R['complete']['circles'] == 2 and R['complete']['dust'] == 300 and R['complete']['open'] == 3 and R['complete']['now'] == 3 and R['complete']['three'] != s['name']),
        ('circle two moment', all(R['moment'][k] for k in ('done', 'opened')) and R['moment']['cells'] == 10),
        ('only once', not R['once']['again'] and not R['once']['tell']),
        ('hall by circle', len(R['hall']['heads']) == 3 and R['hall']['heads'][2] == 'Circle one' and R['hall']['frames'] == 30),
        ('the same circles every time', R['same']),
        ('older save', R['older save']),
        ('What\'s new', R['news']),
        ('no errors', not errs),
    ])

asyncio.run(main())
