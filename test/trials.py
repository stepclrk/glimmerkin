# Trials (spec section 4.4.17) in a phone-sized headless browser: no arch before eight quests; after them, a Stonesong
# world can have a stone arch in a wall. Walking onto a carved stone reads its clue; the rune lock takes three runes,
# marks each try, and keeps the tries. A right order wins a badge and 15 stardust; three wrong ones seal the arch for
# that world only, the quest carries on, and nothing else is lost. The journal keeps the count. The potion pot, in
# Emberfall: a mix from the pantry, what each try says, berries used up only by the right mix. Mirror light, in
# Gloamglass, and tide pools, in Tidehollow. Stepping song, in Cloudspire, and boulder push, in Mossroot.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 4519; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
# Starts Stonesong quests from seed 1000 up until one has a trial (or none in 60 tries), and opens every way.
FIND = """() => { for (let s = 1000; s < 1060; s++) { closeSheet(); S.pet.rest = 100; startQuest({seed: s, biome: 'stonesong', size: 'vale', name: 'Rune Rise'}); if (Q.world.trial) {
  const w = Q.world; w.cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; }); Q.gateOpen = true; Q.songOpen = true; return s; } Q = null; scene = 'home'; } return -1; }"""
COUNT = """() => { let n = 0; for (let s = 1000; s < 1060; s++) { closeSheet(); S.pet.rest = 100; startQuest({seed: s, biome: 'stonesong', size: 'vale', name: 'Rune Rise'}); if (Q.world.trial) n++; Q = null; scene = 'home'; } closeSheet(); return n; }"""
TAP_ARCH = "() => { const a = Q.world.trial; questTap({x: Q.ox + (a.x + 0.5) * Q.ts, y: Q.oy + (a.y + 0.5) * Q.ts}); }"
TRIAL = "(() => { const a = Q.world.trial; return Q.world.cells[a.y * Q.world.W + a.x].trial; })()"
SHEET = "() => ({ h2: (ui.sheet.querySelector('h2') || {}).textContent || '', text: ui.sheet.textContent, slots: ui.sheet.querySelectorAll('.rrow').length, marks: [...ui.sheet.querySelectorAll('.rmk:not(.rlegend .rmk)')].map(e => e.className.replace('rmk ', '')), go: (b => !!b && b.matches(':disabled,.locked'))(ui.sheet.querySelector('[data-do=go]')), open: !ui.sheet.hidden })"
# Picks three runes in the sheet by tapping them, then taps Try this order.
PICK = "async ks => { for (const k of ks) { ui.sheet.querySelector('[data-do=pick][data-k=' + k + ']').click(); await new Promise(r => setTimeout(r, 30)); } }"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_function("typeof S !== 'undefined' && S && S.pet && scene === 'home'", timeout=15000)
        ev = page.evaluate
        await ev("""() => { window.__fast = true; closeSheet(); S.quests = 7; S.seen = UNLOCKS.map(u => u.id).filter(i => i !== 'trials'); S.news = NEWS_V; S.pet.rest = 100; S.pet.asleep = false;
          S.party = S.littles.slice(0, 2).map(l => l.id); window.__toasts = []; const t0 = toast; window.toast = (m, ms) => { __toasts.push(m); t0(m, ms); }; }""")
        rec('before eight quests', await ev(COUNT))
        await ev("() => { S.quests = 8; }")
        rec('unlock', await ev("() => ({ due: UNLOCKS.find(u => u.id === 'trials').at, open: unlocked('trials'), news: NEWS.some(n => n.v === 49 && n.need === 'trials') })"))
        await ev("() => { S.seen.push('trials'); }")
        rec('after eight quests', await ev(COUNT))
        seed = rec('seed', await ev(FIND))
        if seed < 0: finish([('a Stonesong world with a trial', False)])
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(SHOTS, 'trial-world.png'))

        # walking onto each carved stone reads its clue (stepping by tapping the stone, as a player does)
        stones = await ev("() => Q.world.cells.map((c, k) => c.rune ? k : -1).filter(k => k >= 0)")
        for k in stones:
            await ev("k => { Q.busy = false; closeSheet(); const [x, y] = qXY(k); questTap({x: Q.ox + (x + 0.5) * Q.ts, y: Q.oy + (y + 0.5) * Q.ts}); }", k)
            await page.wait_for_function("k => qKey(Q.px, Q.py) === k && !Q.busy", arg=k, timeout=15000)
        rec('stones read', await ev("() => ({ found: " + TRIAL + ".found.slice().sort(), toasts: __toasts.filter(t => t.startsWith('A carved stone')).length })"))

        # the arch's sheet: three clues, the picker, nothing to try until three runes are set
        await ev(TAP_ARCH)
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.rpick')")
        rec('sheet', await ev(SHEET))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-sheet.png'))
        ans = await ev("() => " + TRIAL + ".ans.slice()")
        kinds = await ev("() => RUNE_KINDS.slice()")
        wrong = [k for k in kinds if k not in ans][:3]       # none of these is in the lock
        near = [ans[1], ans[2], ans[0]]                     # all in it, none in place
        # a wrong try: marked, and kept
        await ev(PICK, wrong)
        rec('three set', await ev(SHEET))
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".tries === 1 && !!ui.sheet.querySelector('.rlegend')")
        rec('try 1', await ev(SHEET))
        await ev(PICK, near)
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".tries === 2")
        rec('try 2', await ev(SHEET))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-tries.png'))
        # taking a rune back out of a slot
        await ev(PICK, ans[:2])
        await ev("() => ui.sheet.querySelector('[data-do=un][data-i=\"0\"]').click()")
        rec('take one out', await ev("() => " + TRIAL + ".sel.slice()"))
        await ev("() => { " + TRIAL + ".sel = []; openTrial(qKey(Q.world.trial.x, Q.world.trial.y)); }")
        dust0 = await ev("() => ({ loot: Q.loot.dust, j: JSON.parse(JSON.stringify(S.j.trials)) })")
        await ev(PICK, ans)
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".done")
        rec('won', await ev("d => ({ h2: ui.sheet.querySelector('h2').textContent, text: ui.sheet.textContent, gained: Q.loot.dust - d.loot, j: S.j.trials, seed: trialSeed(Q.world, 'rune'), seeds: ensureGarden().seeds[trialSeed(Q.world, 'rune')] || 0, cape: S.wardrobe.includes('cape') })", dust0))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-won.png'))
        await ev("() => closeSheet()")
        __ = await ev("() => { __toasts.length = 0; }")
        await ev(TAP_ARCH); await page.wait_for_timeout(100)
        rec('won arch tapped', await ev("() => ({ sheet: !ui.sheet.hidden, toast: __toasts.slice(-1)[0] || '' })"))

        # a second world: three wrong tries seal it, and the quest carries on
        await ev("() => { closeSheet(); Q = null; scene = 'home'; }")
        seed2 = rec('seed 2', await ev(FIND.replace('s = 1000', 's = %d' % (seed + 1))))
        before = await ev("() => ({ dust: Q.loot.dust, shards: Q.loot.shards, j: JSON.parse(JSON.stringify(S.j.trials)) })")
        await ev(TAP_ARCH)
        await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.rpick')")
        ans2 = await ev("() => " + TRIAL + ".ans.slice()")
        wrong2 = [k for k in kinds if k not in ans2][:3]
        for i in range(3):
            await ev(PICK, wrong2)
            await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
            await page.wait_for_function("n => " + TRIAL + ".tries === n", arg=i + 1)
        rec('sealed', await ev("b => ({ h2: ui.sheet.querySelector('h2').textContent, text: ui.sheet.textContent, sealed: " + TRIAL + ".sealed, dust: Q.loot.dust - b.dust, shards: Q.loot.shards - b.shards, done: Q.done, j: S.j.trials, before: b.j })", before))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-sealed.png'))
        await ev("() => { closeSheet(); __toasts.length = 0; }")
        await ev(TAP_ARCH); await page.wait_for_timeout(100)
        rec('sealed arch tapped', await ev("() => ({ sheet: !ui.sheet.hidden, toast: __toasts.slice(-1)[0] || '' })"))

        # the journal
        await ev("() => { closeSheet(); Q = null; scene = 'home'; setSceneUI(); openJournal(); }")
        await page.wait_for_function("!ui.sheet.hidden")
        rec('journal', await ev("() => { const h = [...ui.sheet.querySelectorAll('h3')].find(e => e.textContent.startsWith('Trials')); return h ? h.textContent : ''; }"))
        rec('journal cape', await ev("() => ui.sheet.textContent.includes('Win 10 trials to earn it. 1 so far.')"))
        # an older save, without trials, loads with them at nothing
        rec('old save', await ev("() => { delete S.j.trials; afterLoad(); return S.j.trials; }"))

        # the potion pot, in Emberfall: with no berries the pot only says so
        await ev("() => { closeSheet(); S.pet.rest = 100; S.pantry = {}; }")
        pseed = rec('potion seed', await ev(FIND.replace("'stonesong'", "'emberfall'")))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden")
        rec('pot, no berries', await ev("() => ({ text: ui.sheet.textContent, ans: " + TRIAL + ".ans || null, tries: " + TRIAL + ".tries, pick: !!ui.sheet.querySelector('.rpick') })"))
        await ev("() => { closeSheet(); S.pantry = { ember: 3, tide: 2, stone: 1, bloom: 2, gale: 1, glow: 2 }; }")
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.rpick')")
        pot = rec('pot', await ev("() => { const T = " + TRIAL + "; return { text: ui.sheet.textContent, ans: T.ans.slice(), hint: T.hint, smell: BERRY[T.hint], fits: ELS.every(el => T.ans.filter(b => b === el).length <= S.pantry[el]), steam: !!ui.sheet.querySelector('.psteam .pc'), btn: ui.sheet.querySelector('[data-do=go]').textContent }; }"))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-potion.png'))
        # one Pebblenut in the pantry: once it is in a slot, it cannot be picked again
        await ev(PICK, ['stone'])
        rec('pot, last of a berry', await ev("() => ({ off: ui.sheet.querySelector('[data-do=pick][data-k=stone]').disabled, ember: ui.sheet.querySelector('[data-do=pick][data-k=ember]').disabled })"))
        await ev("() => ui.sheet.querySelector('[data-do=un][data-i=\"0\"]').click()")
        wrongmix = await ev("() => { const T = " + TRIAL + "; return POTION_ALL.find(m => m.join() !== T.ans.join() && ELS.every(el => m.filter(b => b === el).length <= S.pantry[el])); }")
        pan0 = await ev("() => JSON.parse(JSON.stringify(S.pantry))")
        await ev(PICK, wrongmix)
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".tries === 1")
        rec('pot, wrong mix', await ev("p => ({ said: (ui.sheet.querySelector('.prow small') || {}).textContent || '', pantry: JSON.stringify(S.pantry) === JSON.stringify(p), marks: " + TRIAL + ".past[0].marks })", pan0))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-potion-try.png'))
        await ev("() => { S.j.trials.won = 9; }")   # this win is the tenth: the trial cape
        pd = await ev("() => ({ dust: Q.loot.dust, j: JSON.parse(JSON.stringify(S.j.trials)) })")
        await ev(PICK, pot['ans'])
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".done")
        rec('pot, right mix', await ev("([p, d]) => ({ h2: ui.sheet.querySelector('h2').textContent, spent: ELS.map(el => p[el] - (S.pantry[el] || 0)), dust: Q.loot.dust - d.dust, j: S.j.trials, cape: S.wardrobe.includes('cape'), said: ui.sheet.textContent.includes('The trial cape') })", [pan0, pd]))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-cape.png'))
        rec('cape worn', await ev("() => { closeSheet(); S.pet.wear = { neck: 'cape' }; return { where: wearWhere('cape'), drawn: (() => { const c = document.createElement('canvas'); c.width = c.height = 80; drawWearIcon(c.getContext('2d'), 'cape', 40, 40, 70); return [...c.getContext('2d').getImageData(0, 0, 80, 80).data].some((v, i) => i % 4 === 3 && v > 0); })() }; }"))
        # a second pot, three wrong mixes: sealed, and every berry still in the pantry
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        rec('potion seed 2', await ev(FIND.replace("'stonesong'", "'emberfall'").replace('s = 1000', 's = %d' % (pseed + 1))))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.rpick')")
        pan1 = await ev("() => JSON.parse(JSON.stringify(S.pantry))")
        wrong3 = await ev("() => { const T = " + TRIAL + "; return POTION_ALL.filter(m => m.join() !== T.ans.join() && ELS.every(el => m.filter(b => b === el).length <= S.pantry[el])).slice(0, 3); }")
        for i, m in enumerate(wrong3):
            await ev(PICK, m)
            await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
            await page.wait_for_function("n => " + TRIAL + ".tries === n", arg=i + 1)
        rec('pot, sealed', await ev("p => ({ h2: ui.sheet.querySelector('h2').textContent, text: ui.sheet.textContent, pantry: JSON.stringify(S.pantry) === JSON.stringify(p), sealed: " + TRIAL + ".sealed })", pan1))

        # mirror light, in Gloamglass: turning is free, lighting is a try, the beam shows where it went
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        rec('mirror seed', await ev(FIND.replace("'stonesong'", "'gloamglass'")))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.mgrid')")
        rec('mirror', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, mirrors: ui.sheet.querySelectorAll('[data-do=turn]').length, n: " + TRIAL + ".mirrors.length, lamp: !!ui.sheet.querySelector('.mlamp'), crystal: !!ui.sheet.querySelector('.mcry'), beam: !!ui.sheet.querySelector('.mbeam') })"))
        t0 = await ev("() => " + TRIAL + ".turns[0]")
        await ev("() => ui.sheet.querySelector('[data-do=turn][data-i=\"0\"]').click()")
        rec('mirror turned', await ev("t => ({ turned: " + TRIAL + ".turns[0] !== t, tries: " + TRIAL + ".tries })", t0))
        await ev("() => ui.sheet.querySelector('[data-do=turn][data-i=\"0\"]').click()")   # back as it was: not lit
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".tries === 1")
        rec('mirror try', await ev("() => ({ beam: !!ui.sheet.querySelector('.mbeam polyline'), said: (ui.sheet.querySelector('.msaid') || {}).textContent || '' })"))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-mirror.png'))
        # turn the mirrors that need it, by tapping them, and light it
        await ev("""async () => { const T = """ + TRIAL + """, way = mirrorWay(T); for (let i = 0; i < way.length; i++) if (T.turns[i] !== way[i]) { ui.sheet.querySelector('[data-do=turn][data-i="' + i + '"]').click(); await new Promise(r => setTimeout(r, 20)); } }""")
        await ev("() => ui.sheet.querySelector('[data-do=go]').click()")
        await page.wait_for_function("() => " + TRIAL + ".done")
        rec('mirror won', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, lit: !!ui.sheet.querySelector('.mcry.on') })"))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-mirror-won.png'))

        # tide pools, in Tidehollow: pour the fewest pours by tapping the pools
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        poolseed = rec('pools seed', await ev(FIND.replace("'stonesong'", "'tidehollow'")))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.pools')")
        rec('pools', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, n: ui.sheet.querySelectorAll('[data-do=pool]').length, again: ui.sheet.querySelector('[data-do=again]').disabled, text: ui.sheet.textContent })"))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-pools.png'))
        # a pour that does nothing useful, then Start again: a try used, and the pools filled afresh
        await ev("() => { ui.sheet.querySelector('[data-do=pool][data-i=\"2\"]').click(); ui.sheet.querySelector('[data-do=pool][data-i=\"0\"]').click(); }")
        moved = await ev("() => ({ used: " + TRIAL + ".used, st: " + TRIAL + ".st.slice() })")
        await ev("() => ui.sheet.querySelector('[data-do=again]').click()")
        await page.wait_for_function("() => " + TRIAL + ".tries === 1")
        rec('pools again', await ev("m => ({ moved: m, tries: " + TRIAL + ".tries, st: " + TRIAL + ".st.slice(), start: " + TRIAL + ".start.slice(), used: " + TRIAL + ".used })", moved))
        await ev("""async () => { const T = """ + TRIAL + """, key = s => s.join(), seen = new Map([[key(T.start), null]]), qu = [T.start]; let end = null;
          while (qu.length && !end) { const st = qu.shift(); for (let a = 0; a < 3 && !end; a++) for (let b = 0; b < 3; b++) { const nx = poolsPour(T.sizes, st, a, b); if (nx && !seen.has(key(nx))) { seen.set(key(nx), [st, a, b]); if (nx.includes(T.goal)) { end = nx; break; } qu.push(nx); } } }
          const steps = []; for (let s = end; seen.get(key(s)); s = seen.get(key(s))[0]) steps.unshift(seen.get(key(s)).slice(1));
          for (const [a, b] of steps) { ui.sheet.querySelector('[data-do=pool][data-i="' + a + '"]').click(); await new Promise(r => setTimeout(r, 20)); if (T.done) break; ui.sheet.querySelector('[data-do=pool][data-i="' + b + '"]').click(); await new Promise(r => setTimeout(r, 20)); } }""")
        await page.wait_for_function("() => " + TRIAL + ".done")
        rec('pools won', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, goal: !!ui.sheet.querySelector('.pool.goal'), j: S.j.trials })"))
        # a second pools world: three tries that run out of moves seal it
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        rec('pools seed 2', await ev(FIND.replace("'stonesong'", "'tidehollow'").replace('s = 1000', 's = %d' % (poolseed + 1))))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.pools')")
        await ev("""async () => { const T = """ + TRIAL + """, tap = i => ui.sheet.querySelector('[data-do=pool][data-i="' + i + '"]').click();
          for (let n = 0; n < 200 && !T.sealed && !T.done; n++) { let mv = null; for (let a = 0; a < 3 && !mv; a++) for (let b = 0; b < 3; b++) { const nx = poolsPour(T.sizes, T.st, a, b); if (nx && !nx.includes(T.goal)) { mv = [a, b]; break; } }
            if (!mv) break; tap(mv[0]); await new Promise(r => setTimeout(r, 5)); tap(mv[1]); await new Promise(r => setTimeout(r, 5)); } }""")
        rec('pools sealed', await ev("() => ({ sealed: " + TRIAL + ".sealed, done: " + TRIAL + ".done, h2: ui.sheet.querySelector('h2').textContent, tries: " + TRIAL + ".tries })"))

        # stepping song, in Cloudspire: the wind plays, then step the tune back; a wrong step is a try
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        rec('song seed', await ev(FIND.replace("'stonesong'", "'cloudspire'")))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.spads')")
        rec('song playing', await ev("() => ({ playing: " + TRIAL + ".playing, said: ui.sheet.querySelector('.msaid').textContent, pads: ui.sheet.querySelectorAll('[data-do=pad]').length })"))
        await page.wait_for_function("() => !" + TRIAL + ".playing", timeout=15000)
        PAD = "i => ui.sheet.querySelector('[data-do=pad][data-i=\"' + i + '\"]').click()"
        tune = await ev("() => " + TRIAL + ".tune.slice()")
        await ev(PAD, tune[0])
        rec('song step', await ev("() => ({ step: " + TRIAL + ".step, said: ui.sheet.querySelector('.msaid').textContent })"))
        await ev(PAD, (tune[1] + 1) % 4)   # the wrong pad
        await page.wait_for_function("() => " + TRIAL + ".tries === 1")
        rec('song miss', await ev("() => ({ tries: " + TRIAL + ".tries, round: " + TRIAL + ".round, step: " + TRIAL + ".step, text: ui.sheet.textContent })"))
        await page.wait_for_function("() => !" + TRIAL + ".playing", timeout=15000)
        for r in range(1, 6):
            for i in range(r + 1):
                await page.wait_for_function("() => !" + TRIAL + ".playing || " + TRIAL + ".done", timeout=15000)
                await ev(PAD, tune[i])
        await page.wait_for_function("() => " + TRIAL + ".done", timeout=15000)
        rec('song won', await ev("() => ui.sheet.querySelector('h2').textContent"))

        # boulder push, in Mossroot: walk, push, slide, undo, and every plate pressed
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        rec('boulder seed', await ev(FIND.replace("'stonesong'", "'mossroot'")))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.bgrid')")
        rec('boulder', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, boulders: ui.sheet.querySelectorAll('.bb').length, plates: ui.sheet.querySelectorAll('.plate').length, me: !!ui.sheet.querySelector('.bgrid canvas'), said: ui.sheet.querySelector('.msaid').textContent })"))
        await page.screenshot(path=os.path.join(SHOTS, 'trial-boulder.png'))
        # the fewest pushes, found by search here and played by tapping: walk beside each boulder, then push it
        await ev("""async () => { const T = """ + TRIAL + """, B = T.board, W = BOULDER_W, tap = k => ui.sheet.querySelector('[data-do=cell][data-k="' + k + '"]').click(), wait = () => new Promise(r => setTimeout(r, 10));
          const key = s => s.p + '|' + s.b.join(), seen = new Map([[key(T.st), null]]); let qu = [T.st], end = null;
          while (qu.length && !end) { const nq = []; for (const s of qu) { const r = boulderReach(B, s); for (let i = 0; i < s.b.length && !end; i++) { const k = s.b[i], x = k % W, y = (k - x) / W; for (let h = 0; h < 4; h++) { const px = x - [0, 1, 0, -1][h], py = y - [-1, 0, 1, 0][h], pk = py * W + px; if (px < 0 || py < 0 || px >= W || py >= BOULDER_H || !r.has(pk)) continue; const n = boulderPush(B, s, i, h); if (!n || seen.has(key(n))) continue; seen.set(key(n), [s, pk, k]); if (boulderDone(B, n)) { end = n; break; } nq.push(n); } } } qu = nq; }
          const steps = []; for (let s = end; seen.get(key(s)); s = seen.get(key(s))[0]) steps.unshift(seen.get(key(s)).slice(1));
          window.__bsteps = steps.length;
          for (const [pk, bk] of steps) { if (T.st.p !== pk) { tap(pk); await wait(); } tap(bk); await wait(); } }""")
        await page.wait_for_function("() => " + TRIAL + ".done", timeout=20000)
        rec('boulder won', await ev("() => ({ h2: ui.sheet.querySelector('h2').textContent, pushes: " + TRIAL + ".pushes, least: " + TRIAL + ".board.least, steps: __bsteps })"))
        # a second board: a push, then undo; then Start again three times seals it
        await ev("() => { closeSheet(); Q = null; scene = 'home'; S.pet.rest = 100; }")
        await ev(FIND.replace("'stonesong'", "'mossroot'").replace('s = 1000', 's = 1100').replace('s < 1060', 's < 1200'))
        await ev(TAP_ARCH); await page.wait_for_function("!ui.sheet.hidden && ui.sheet.querySelector('.bgrid')")
        PUSH_ANY = """async () => { const T = """ + TRIAL + """, B = T.board, W = BOULDER_W, r = boulderReach(B, T.st), tap = k => ui.sheet.querySelector('[data-do=cell][data-k="' + k + '"]').click();
          for (let i = 0; i < T.st.b.length; i++) { const k = T.st.b[i], x = k % W, y = (k - x) / W; for (let h = 0; h < 4; h++) { const px = x - [0, 1, 0, -1][h], py = y - [-1, 0, 1, 0][h], pk = py * W + px; if (px < 0 || py < 0 || px >= W || py >= BOULDER_H || !r.has(pk) || !boulderPush(B, T.st, i, h)) continue; if (T.st.p !== pk) tap(pk); await new Promise(z => setTimeout(z, 10)); tap(k); return true; } } return false; }"""
        before = await ev("() => JSON.stringify(" + TRIAL + ".st)")
        rec('boulder pushed', await ev(PUSH_ANY))
        await ev("() => ui.sheet.querySelector('[data-do=undo]').click()")
        rec('boulder undo', await ev("b => ({ back: JSON.stringify(" + TRIAL + ".st.b) === JSON.stringify(JSON.parse(b).b), left: " + TRIAL + ".undoLeft, off: ui.sheet.querySelector('[data-do=undo]').disabled })", before))
        for i in range(3):
            await ev(PUSH_ANY)
            await page.wait_for_function("() => !ui.sheet.querySelector('[data-do=again]') || !ui.sheet.querySelector('[data-do=again]').disabled")
            if await ev("() => " + TRIAL + ".sealed || " + TRIAL + ".done"): break
            await ev("() => ui.sheet.querySelector('[data-do=again]').click()")
            await page.wait_for_function("n => " + TRIAL + ".tries === n", arg=i + 1)
        rec('boulder sealed', await ev("() => ({ sealed: " + TRIAL + ".sealed, h2: ui.sheet.querySelector('h2').textContent, text: ui.sheet.textContent })"))
        await b.close()

    R = RESULTS
    rec('errors', errs)
    finish([
        ('no trials before eight quests', R['before eight quests'] == 0),
        ('trials open at eight quests, with a what\'s new entry', R['unlock'] == {'due': 8, 'open': True, 'news': True}),
        ('some Stonesong worlds have a trial after eight quests', 5 <= R['after eight quests'] <= 40),
        ('walking onto the carved stones reads all three clues', R['stones read']['found'] == [1, 2, 3] and R['stones read']['toasts'] >= 3),
        ('the arch opens the rune lock, with three clues found and nothing to try yet', R['sheet']['h2'] == 'The rune lock' and 'Carved stones · 3 of 3 found' in R['sheet']['text'] and R['sheet']['go'] and '3 tries left' in R['sheet']['text']),
        ('three runes set, the try is allowed', not R['three set']['go']),
        ('a try of runes not in the lock is marked so, and kept', R['try 1']['marks'] == ['no'] * 3 and '2 tries left' in R['try 1']['text']),
        ('a try with every rune out of place is marked so', R['try 2']['marks'][3:] == ['near'] * 3 and '1 try left' in R['try 2']['text']),
        ('a rune can be taken back out', len(R['take one out']) == 1),
        ('a won trial brings a rare seed of a crossed flower of its world type, waiting in the garden', '+' in R['won']['seed'] and 'stone' in R['won']['seed'] and R['won']['seeds'] == 1 and 'A rare seed' in R['won']['text'] and not R['won']['cape']),
        ('the tenth trial won brings the trial cape, said on the sheet', R['pot, right mix']['cape'] and R['pot, right mix']['said']),
        ('the trial cape says where it comes from and draws', R['cape worn']['where'] == 'Earned by winning 10 trials.' and R['cape worn']['drawn']),
        ('the journal shows how far off the cape is', R['journal cape']),
        ('the right order wins a badge and 15 stardust', R['won']['h2'] == 'The rune lock opens' and 'A trial badge' in R['won']['text'] and R['won']['gained'] == 15 and R['won']['j']['won'] == 1 and R['won']['j']['tried'] == 1 and R['won']['j']['kinds'] == {'rune': 1}),
        ('a won arch says so and opens nothing', not R['won arch tapped']['sheet'] and 'is won' in R['won arch tapped']['toast']),
        ('three wrong tries seal the arch, and nothing else is lost', R['sealed']['sealed'] and R['sealed']['h2'] == 'The rune lock is sealed' and 'Nothing is lost' in R['sealed']['text'] and R['sealed']['dust'] == 0 and R['sealed']['shards'] == 0 and not R['sealed']['done'] and R['sealed']['j']['tried'] == R['sealed']['before']['tried'] + 1 and R['sealed']['j']['won'] == R['sealed']['before']['won']),
        ('a sealed arch says so and opens nothing', not R['sealed arch tapped']['sheet'] and 'sealed in this world' in R['sealed arch tapped']['toast']),
        ('the journal counts trials won and tried', R['journal'] == 'Trials · 1 won of 2 tried · 1 of 6 kinds'),
        ('an older save loads with no trials yet', R['old save'] == {'tried': 0, 'won': 0, 'kinds': {}}),
        ('a potion pot with no berries says so, and nothing is tried', 'you have none' in R['pot, no berries']['text'] and R['pot, no berries']['ans'] is None and R['pot, no berries']['tries'] == 0 and not R['pot, no berries']['pick']),
        ('the pot\'s mix comes from the pantry, with one berry named by its smell', R['pot']['fits'] and R['pot']['hint'] in R['pot']['ans'] and ('It smells of ' + R['pot']['smell']) in R['pot']['text'] and R['pot']['steam'] and R['pot']['btn'] == 'Stir it in' and 'used up only when the mix is right' in R['pot']['text']),
        ('the last of a berry cannot be picked twice', R['pot, last of a berry'] == {'off': True, 'ember': False}),
        ('a wrong mix says how many berries are right and how warm it is, and spends nothing', R['pot, wrong mix']['pantry'] and 'of 3 berr' in R['pot, wrong mix']['said'] and ('warm' in R['pot, wrong mix']['said']) and R['pot, wrong mix']['marks']['right'] < 3),
        ('the right mix wins, uses up its three berries and gives 15 stardust', R['pot, right mix']['h2'] == 'The potion pot opens' and sum(R['pot, right mix']['spent']) == 3 and R['pot, right mix']['dust'] == 15 and R['pot, right mix']['j']['kinds'].get('potion') == 1),
        ('mirror light shows a board of mirrors to turn, the lamp and the crystal', R['mirror']['h2'] == 'Mirror light' and R['mirror']['mirrors'] == R['mirror']['n'] >= 4 and R['mirror']['lamp'] and R['mirror']['crystal'] and not R['mirror']['beam']),
        ('turning a mirror is free', R['mirror turned'] == {'turned': True, 'tries': 0}),
        ('lighting the lamp is a try, and shows where the beam went', R['mirror try']['beam'] and R['mirror try']['said'].startswith('Try 1: The beam')),
        ('mirrors turned the right way light the crystal and win', R['mirror won']['h2'] == 'Mirror light opens' and R['mirror won']['lit']),
        ('tide pools shows three pools and the amount asked', R['pools']['h2'] == 'Tide pools' and R['pools']['n'] == 3 and R['pools']['again'] and 'exactly' in R['pools']['text']),
        ('Start again after a pour uses a try and fills the pools afresh', R['pools again']['moved']['used'] == 1 and R['pools again']['tries'] == 1 and R['pools again']['st'] == R['pools again']['start'] and R['pools again']['used'] == 0),
        ('pouring the right pours wins', R['pools won']['h2'] == 'Tide pools opens' and R['pools won']['goal'] and R['pools won']['j']['kinds'].get('pools') == 1),
        ('three tries that run out of moves seal the pools', R['pools sealed']['sealed'] and not R['pools sealed']['done'] and R['pools sealed']['h2'] == 'Tide pools is sealed' and R['pools sealed']['tries'] == 3),
        ('the stepping song plays its round first, on four pads', R['song playing']['playing'] and R['song playing']['said'] == 'Listen…' and R['song playing']['pads'] == 4),
        ('a right step moves on to the next', R['song step']['step'] == 1 and 'step 2 of 2' in R['song step']['said']),
        ('a wrong step is a try, and the round starts over', R['song miss']['tries'] == 1 and R['song miss']['round'] == 1 and R['song miss']['step'] == 0 and 'was the wrong one' in R['song miss']['text']),
        ('stepping all five rounds wins', R['song won'] == 'Stepping song opens'),
        ('boulder push shows three boulders, three plates and the Glimmerkin', R['boulder']['h2'] == 'Boulder push' and R['boulder']['boulders'] == 3 and R['boulder']['plates'] == 3 and R['boulder']['me'] and R['boulder']['said'].startswith('0 of 3 plates')),
        ('the fewest pushes, tapped out, press every plate and win', R['boulder won']['h2'] == 'Boulder push opens' and R['boulder won']['pushes'] == R['boulder won']['least'] == R['boulder won']['steps']),
        ('a push can be undone once a try', R['boulder pushed'] and R['boulder undo'] == {'back': True, 'left': 0, 'off': True}),
        ('three tries ended by Start again seal the boulders', R['boulder sealed']['sealed'] and R['boulder sealed']['h2'] == 'Boulder push is sealed' and 'It can be done in' in R['boulder sealed']['text']),
        ('three wrong mixes seal the pot, and every berry is still in the pantry', R['pot, sealed']['sealed'] and R['pot, sealed']['h2'] == 'The potion pot is sealed' and R['pot, sealed']['pantry'] and 'still in the pantry' in R['pot, sealed']['text']),
        ('no script errors', not errs),
    ])

asyncio.run(main())
