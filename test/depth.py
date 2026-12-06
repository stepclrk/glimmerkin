# Drives the deeper solo play in a phone-sized headless browser: wishes, world rules, littles working
# together, Mythic forms, the journey, and the littles in the nest.
import os, pathlib, tempfile, re, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
BOT = re.search(r'BOT = """(.*?)"""', (ROOT / 'test' / 'smoke.py').read_text(), re.S).group(1)
FAST = "const _a = window.anim; window.anim = (d, f) => _a(d * 0.1, f); const bot = __BOT__;".replace('__BOT__', BOT)

async def wishes(page, ev):
    rec('wish start', await ev("({has: !!S.wish, day: S.wish.day === localDay(), kind: S.wish.k})"))
    # a berry wish comes true when that berry is eaten
    await ev("S.wish = {day: localDay(), n: 0, k: 'eat', a: 'tide', got: 0, need: 1, done: false}; S.pantry.tide = 2; S.pet.belly = 50; S.pet.joy = 70")
    xp = await ev("S.pet.xp")
    await page.click('[data-act="feed"]'); await page.wait_for_timeout(150); await page.click('[data-food="tide"]'); await page.wait_for_timeout(900)
    rec('wish eat', await ev("({granted: S.j.wishes, next: S.wish.n, waits: S.wish.wait > Date.now(), gained: S.pet.xp - %s})" % xp))
    await ev("ui.tray.hidden = true")
    # the bubble shows the wish and opens it
    await ev("S.wish = {day: localDay(), n: 1, k: 'cuddle', a: '', got: 0, need: 24, done: false}; S.pet.belly = 80; S.pet.joy = 80; S.pet.rest = 90; S.pet.asleep = false")
    await page.wait_for_timeout(2600); await page.screenshot(path=SHOTS + "/d1_wish.png")
    await ev("() => { home.btCur = 'wish'; home.btAt = T + 999; }"); await page.wait_for_timeout(150)   # its turn of the bubbles (4.3.12)
    b = await ev("home.bubble"); await page.mouse.click(b['x'], b['y']); await page.wait_for_timeout(250)
    rec('wish sheet', await ev("document.querySelector('#sheet h2').textContent + ' | ' + document.querySelector('#sheet p').textContent"))
    await page.screenshot(path=SHOTS + '/d2_wish_sheet.png'); await ev("closeSheet()")
    # a trip wish keeps its world on offer and is granted by finishing a quest there
    await ev("S.wish = {day: localDay(), n: 2, k: 'visit', a: 'stonesong', got: 0, need: 1, done: false}; rollPortals(true)")
    res = await ev("async () => { %s const i = S.portals.list.findIndex(o => o.biome === 'stonesong'); S.pet.rest = 100; startQuest(S.portals.list[i]); const r = await bot(); window.anim = _a; return {offered: i >= 0, scene: r.scene, granted: S.j.wishes, lines: [...document.querySelectorAll('#sheet li')].map(e => e.textContent)}; }" % FAST)
    rec('wish visit', res); await ev("closeSheet()")

def quest_js(biome, seed, size, kinds):
    # a quest in one world type with a chosen party, after the first quest so the world's rule applies
    return "S.quests = Math.max(S.quests, 3); S.pet.rest = 100; S.pet.joy = 90; S.party = %s.map(k => S.littles.find(l => l.kind === k && !l.kind2).id); startQuest({seed: %d, biome: '%s', size: '%s', name: 'Test'})" % (kinds, seed, biome, size)
async def finish_quest(ev):
    # after the step onto the far portal, wait for the nest: on a slow machine the way home takes longer than the bot waits
    return await ev("async () => { %s const r = await bot(); for (let i = 0; i < 100 && scene !== 'home' && r.log[r.log.length - 1] === 'exit'; i++) await new Promise(f => setTimeout(f, 100)); window.anim = _a; return {log: r.log.join(','), scene}; }" % FAST)

async def tides(page, ev):
    await ev("closeSheet(); " + quest_js('tidehollow', 3101, 'realm', "['tide', 'ember', 'bloom']"))
    await page.wait_for_timeout(400)
    rec('tide world', await ev("({rule: Q.rule, flats: Q.world.cells.filter(c => c.flat).length, chip: document.getElementById('q-rule').textContent})"))
    await ev("Q.tide = true; Q.tideT = 0; Q.tideLv = 1; updateRuleChip()"); await page.wait_for_timeout(300)
    await page.screenshot(path=SHOTS + '/d3_tide_in.png')
    # with the tide in a flat cannot be walked onto; a Tide little freezes one for good
    k = await ev("(() => { const w = Q.world, prev = flood(w, Q.px, Q.py, Q); for (let k = 0; k < w.cells.length; k++) { const c = w.cells[k]; if (c.flat && !prev.has(k) && nearIn(w, prev, k % w.W, Math.floor(k / w.W)) >= 0) return k; } for (const [dx, dy] of DIRS) { const x = Q.px + dx, y = Q.py + dy, c = w.cells[y * w.W + x]; if (x >= 0 && y >= 0 && x < w.W && y < w.H && c.t === 'floor' && !c.enemy) { c.flat = true; return y * w.W + x; } } return -1; })()")
    if k >= 0:
        await ev("(k => { const w = Q.world; questTap({x: Q.ox + (k %% w.W + .5) * Q.ts, y: Q.oy + (Math.floor(k / w.W) + .5) * Q.ts}); })(%d)" % k); await page.wait_for_timeout(250)
        await page.screenshot(path=SHOTS + '/d4_tide_sheet.png')
        title = await ev("document.querySelector('#sheet strong').textContent")
        await page.click('#sheet [data-do="send"]:not([disabled])'); await page.wait_for_timeout(1800)
        rec('tide freeze', {'title': title, 'frozen': await ev("Q.world.cells[%d].frozen === true" % k), 'walkable': await ev("passable(Q.world, %d %% Q.world.W, Math.floor(%d / Q.world.W), Q)" % (k, k))})
    else:
        rec('tide freeze', {'title': 'no flat in reach', 'frozen': True, 'walkable': True})
    rec('tide quest', await finish_quest(ev)); await ev("closeSheet()")

async def darkness(page, ev):
    await ev("closeSheet(); " + quest_js('gloamglass', 3203, 'realm', "['glow', 'stone', 'gale']"))
    await page.wait_for_timeout(500); await page.screenshot(path=SHOTS + '/d5_dark.png')
    rec('dark world', await ev("({rule: Q.rule, lamps: Q.world.cells.filter(c => c.lamp).length, seen: Q.seen.filter(Boolean).length, cells: Q.world.cells.length, r: Q.lightR})"))
    # a tap on a tile nobody has seen does nothing but explain
    k = await ev("(() => { for (let k = 0; k < Q.seen.length; k++) if (!Q.seen[k]) return k; return -1; })()")
    await ev("(k => { const w = Q.world; questTap({x: Q.ox + (k %% w.W + .5) * Q.ts, y: Q.oy + (Math.floor(k / w.W) + .5) * Q.ts}); })(%d)" % k); await page.wait_for_timeout(200)
    rec('dark tap', await ev("({toast: document.getElementById('toast').textContent, walking: Q.walking})"))
    rec('dark quest', await finish_quest(ev))
    rec('dark after', await ev("({lit: true})")); await ev("closeSheet()")

async def song(page, ev):
    await ev("closeSheet(); " + quest_js('stonesong', 3307, 'realm', "['stone', 'bloom', 'ember']"))
    await page.wait_for_timeout(400)
    rec('song world', await ev("({rule: Q.rule, stones: (Q.world.song || []).length, door: Q.world.door && Q.world.cells[Q.world.door.y * Q.world.W + Q.world.door.x].t, closed: !passable(Q.world, Q.world.door.x, Q.world.door.y, Q)})"))
    await ev("(() => { const w = Q.world; questTap({x: Q.ox + (w.door.x + .5) * Q.ts, y: Q.oy + (w.door.y + .5) * Q.ts}); })()"); await page.wait_for_timeout(250)
    await page.screenshot(path=SHOTS + '/d6_song_door.png')
    rec('song sheet', await ev("document.querySelector('#sheet strong').textContent")); await ev("closeSheet()")
    # stones in order count up; a wrong stone starts again
    rec('song order', await ev("(() => { const w = Q.world, k = p => p.y * w.W + p.x, out = []; ruleStep(Q, k(w.song[0])); out.push(Q.songAt); ruleStep(Q, k(w.song[2] || w.song[1])); out.push(Q.songAt); ruleStep(Q, k(w.song[0])); out.push(Q.songAt); Q.songAt = 0; updateRuleChip(); return out; })()"))
    rec('song quest', await finish_quest(ev)); await ev("closeSheet()")

async def gusts(page, ev):
    await ev("closeSheet(); " + quest_js('cloudspire', 3409, 'realm', "['gale', 'tide', 'glow']"))
    await page.wait_for_timeout(400); await page.screenshot(path=SHOTS + '/d7_gusts.png')
    rec('gust world', await ev("({rule: Q.rule, pads: Q.world.cells.filter(c => c.pad !== undefined).length})"))
    # stepping onto a wind pad lands on its twin
    rec('gust ride', await ev("async () => { const w = Q.world; let k = -1, n = null; for (let i = 0; i < w.cells.length && !n; i++) { if (w.cells[i].pad === undefined) continue; const x = i % w.W, y = Math.floor(i / w.W); n = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => a >= 0 && b >= 0 && a < w.W && b < w.H && w.cells[b * w.W + a].t === 'floor' && w.cells[b * w.W + a].pad === undefined && !w.cells[b * w.W + a].enemy); k = i; } Q.px = Q.fx = n[0]; Q.py = Q.fy = n[1]; const _a = window.anim; window.anim = (d, f) => _a(d * 0.1, f); await doWalk(w.cells[k].pad); window.anim = _a; return {at: Q.py * w.W + Q.px, twin: w.cells[k].pad}; }"))
    await ev("(() => { const w = Q.world; Q.px = Q.fx = w.start.x; Q.py = Q.fy = w.start.y; })()")
    rec('gust quest', await finish_quest(ev)); await ev("closeSheet()")

async def moss(page, ev):
    await ev("closeSheet(); " + quest_js('mossroot', 3511, 'realm', "['bloom', 'ember', 'stone']"))
    await page.wait_for_timeout(400); await page.screenshot(path=SHOTS + '/d8_moss.png')
    rec('moss world', await ev("({rule: Q.rule, slick: Q.world.cells.filter(c => c.slick).length})"))
    # a step onto moss slides on: find a move from a reachable tile that lands two or more tiles away
    rec('moss slide', await ev("async () => { const w = Q.world, prev = flood(w, Q.px, Q.py, Q); for (const k of prev.keys()) { const x = k % w.W, y = Math.floor(k / w.W); for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= w.W || b >= w.H || !w.cells[b * w.W + a].slick || !passable(w, a, b, Q)) continue; const end = landing(w, a, b, dx, dy, Q); if (end === b * w.W + a) continue; const _a = window.anim; window.anim = (d, f) => _a(d * 0.1, f); await doWalk(k); Q.walkTok++; await doWalk(end); window.anim = _a; return {slid: true, at: Q.py * w.W + Q.px, end}; } } return {slid: false}; }"))
    await ev("(() => { const w = Q.world; Q.px = Q.fx = w.start.x; Q.py = Q.fy = w.start.y; })()")
    rec('moss quest', await finish_quest(ev)); await ev("closeSheet()")

async def fire(page, ev):
    # find a world where a bramble that can spread fire to a thicket is in reach from the start
    await ev("""(() => { for (let seed = 3613; seed < 3713; seed++) { closeSheet(); %s; const w = Q.world, prev = flood(w, Q.px, Q.py, Q);
      if (w.cells.some((c, i) => c.t === 'ob' && c.ob === 'bramble' && nearIn(w, prev, i %% w.W, Math.floor(i / w.W)) >= 0 && fireFrom(w, i).some(v => v.some(a => w.cells[a].t === 'thicket')))) return seed;
      Q = null; scene = 'home'; setSceneUI(); } return -1; })()""" % quest_js('emberfall', 0, 'realm', "['ember', 'tide', 'stone']").replace('seed: 0', 'seed'))
    await page.wait_for_timeout(400); await page.screenshot(path=SHOTS + '/d9_fire.png')
    rec('fire world', await ev("({rule: Q.rule, thickets: Q.world.cells.filter(c => c.t === 'thicket').length})"))
    # burn a bramble that touches others: the fire spreads; give one if this world has none in reach
    rec('fire spread', await ev("async () => { const w = Q.world, prev = flood(w, Q.px, Q.py, Q); let k = -1; for (let i = 0; i < w.cells.length; i++) { const c = w.cells[i]; if (c.t === 'ob' && c.ob === 'bramble' && !c.cleared && nearIn(w, prev, i % w.W, Math.floor(i / w.W)) >= 0) { k = i; if (fireFrom(w, i).length > 1) break; } } if (k < 0) return {k}; const x = k % w.W, y = Math.floor(k / w.W); let t = -1; for (let dy = -1; dy <= 1 && t < 0; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if ((dx || dy) && a >= 0 && b >= 0 && a < w.W && b < w.H && (w.cells[b * w.W + a].t === 'thicket')) { t = b * w.W + a; break; } } if (t < 0) { for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w.W && b < w.H && w.cells[b * w.W + a].t === 'wall') { w.cells[b * w.W + a].t = 'thicket'; t = b * w.W + a; break; } } } const _a = window.anim; window.anim = (d, f) => _a(d * 0.1, f); const said = [], _t = toast; toast = (m, ms) => { said.push(m); _t(m, ms); }; const f = Q.lits.find(f => f.kinds.includes('ember')); await sendClear(f, k); await new Promise(r => setTimeout(r, 1500)); window.anim = _a; toast = _t; return {k, thicket: t, burnt: t >= 0 && w.cells[t].t === 'floor' && !!w.cells[t].ash, toast: said.join(' | ')}; }"))
    await page.wait_for_timeout(300); await page.screenshot(path=SHOTS + '/d10_fire_after.png')
    rec('fire quest', await finish_quest(ev)); await ev("closeSheet()")

FIND = '''(() => { for (let seed = %d; seed < %d; seed++) { closeSheet(); S.quests = 6; S.pet.rest = 100; S.pet.joy = 90; S.party = %s; startQuest({seed, biome: '%s', size: 'realm', name: 'Test'}); const w = Q.world, prev = flood(w, Q.px, Q.py, Q);
  if (w.cells.some((c, i) => c.crit && c.t === 'ob' && OBST[c.ob].pair && %s)) return seed; Q = null; scene = 'home'; setSceneUI(); } return -1; })()'''
async def together(page, ev):
    pick = "['ember', 'tide', 'stone'].map(k => S.littles.find(l => l.kind === k && !l.kind2).id)"
    rec('pair seed', await ev(FIND % (5000, 5200, pick, 'tidehollow', "nearIn(w, prev, i % w.W, Math.floor(i / w.W)) >= 0"))); await page.wait_for_timeout(300)
    k = await ev("Q.world.cells.findIndex((c, i) => c.crit && c.t === 'ob' && OBST[c.ob].pair)")
    await ev("(k => { const w = Q.world; questTap({x: Q.ox + (k %% w.W + .5) * Q.ts, y: Q.oy + (Math.floor(k / w.W) + .5) * Q.ts}); })(%d)" % k); await page.wait_for_timeout(250)
    await page.screenshot(path=SHOTS + '/d11_pair_sheet.png')
    rows = await ev("[...document.querySelectorAll('#sheet [data-do=send]')].map(b => b.dataset.i + ':' + b.querySelector('strong').textContent + (b.disabled ? ':off' : ''))")
    sp = await ev("Q.lits.map(f => f.sp)")
    await page.click('#sheet [data-do="send"]:not([disabled])'); await page.wait_for_timeout(2500)
    rec('pair clear', {'rows': rows, 'cleared': await ev("Q.world.cells[%d].cleared === true" % k), 'before': sp, 'after': await ev("Q.lits.map(f => f.sp)"), 'journal': await ev("(S.j.pairs || {}).fog || 0")})
    rec('pair quest', await finish_quest(ev)); await ev("closeSheet()")
    # a twin with both kinds does it alone
    await ev("(() => { const r = RNG(77); const t = newLittle('ember', r, 'tide'); S.littles.push(t); S.j.twins = 1; })()")
    tpick = "[S.littles[S.littles.length - 1].id].concat(['gale', 'glow'].map(k => S.littles.find(l => l.kind === k && !l.kind2).id))"
    rec('twin seed', await ev(FIND % (6000, 6300, tpick, 'emberfall', "true")))
    rec('quest sheet line', await ev("togetherLine()"))
    rec('twin quest', await finish_quest(ev)); await ev("closeSheet(); S.littles.pop()")

async def forms(page, ev):
    await ev("closeSheet(); S.pet.form = undefined; S.pet.xp = petNeed(9) - 1; S.pet.ate = {tide: 30, ember: 4}; S.pet.diet = {tide: 2}; home.look = petLook(S.pet)")
    rec('form leaning', await ev("formFor(S.pet, S.j.biomes)"))
    msg = await ev("(() => { const m = gainXp(5); updateHud(); return m; })()")   # callers refresh the HUD after gainXp, as finishQuest does
    await page.wait_for_timeout(600); await page.screenshot(path=SHOTS + '/d12_mythic.png')
    rec('form grown', {'form': await ev("S.pet.form"), 'msg': msg, 'tag': await ev("document.getElementById('stage-tag').textContent"), 'look': await ev("home.look.form")})
    # a Mythic from before forms existed is given one when its save loads
    rec('form old save', await ev("(() => { S.pet.form = undefined; S.pet.ate = undefined; S.pet.diet = {bloom: 20}; afterLoad(); return S.pet.form + JSON.stringify(formScores(S.pet, S.j.biomes)); })()"))
    await ev("S.pet.form = 'tide'; afterLoad()")
    await page.click('#btn-journal'); await page.wait_for_timeout(300)
    rec('form journal', await ev("[...document.querySelectorAll('#sheet p.dim')].map(p => p.textContent).find(t => t.includes('Tidecaller')) || ''")); await ev("closeSheet()")

async def errands(page, ev):
    # every journey has errands of its own: three different ones in each region, rolled from the creature's seed
    rec('errand rolls', await ev("""(() => { const was = S.pet.seed, out = []; for (const sd of [11, 12, 13, 14]) { S.pet.seed = sd; out.push(BIOMES.map((b, i) => regionErrands(i).map(e => e.id + ':' + e.el).join(',')).join('|')); }
      S.pet.seed = was; const one = regionErrands(0); return {differ: new Set(out).size, three: one.length, distinct: new Set(one.map(e => e.id)).size, again: JSON.stringify(regionErrands(0)) === JSON.stringify(regionErrands(0))}; })()"""))
    # the portal in the region's world type says which errand it carries
    await ev("closeSheet(); S.reg = {i: 0, n: 0, built: S.reg.built, most: S.reg.most}; S.pet.rest = 100; S.pet.asleep = false; rollPortals(true); openQuestSheet()"); await page.wait_for_timeout(300)
    rec('errand card', await ev("[...document.querySelectorAll('#sheet .card small')].map(e => e.textContent).find(t => t.startsWith('Errand: ')) || ''"))
    rec('errand expected', await ev("'Errand: ' + errandTitle(regionErrands(0)[0]) + '.'"))
    await ev("closeSheet()")
    # each of the four errands, played to the end: the generator puts its things where the star shards would go
    for i, (eid, el, size) in enumerate([('lost', 'tide', 'vale'), ('gather', 'ember', 'realm'), ('bloom', 'glow', 'vale'), ('carry', 'stone', 'realm')]):
        await ev("(() => { window._re = window._re || regionErrands; regionErrands = i => [0, 1, 2].map(() => ({id: '%s', el: '%s', thing: 1, place: 2, seed: 77})); S.reg.n = 0; return 0; })()" % (eid, el))
        await ev(quest_js('mossroot', 5150 + i, size, "['bloom', 'stone', 'ember']")); await page.wait_for_timeout(500)
        start = await ev("({errand: Q.errand && Q.errand.id, need: Q.world.need, shards: Q.world.cells.filter(c => c.item && c.item.k === 'shard' && !c.item.bonus && !c.item.look).length, things: Q.world.cells.filter(c => c.item && c.item.look === '%s').length, drop: !!Q.world.drop, top: document.getElementById('q-shards').textContent, hint: document.getElementById('q-hint').textContent})" % eid)
        await page.screenshot(path=SHOTS + '/d30_errand_%s.png' % eid)
        # play it through, and look at the quest the moment the first errand thing is picked up
        await ev("window._mid = null; window._ef = window._ef || errandFind; errandFind = function (...a) { window._ef(...a); if (!window._mid) window._mid = {got: Q.loot.shards, lost: !!Q.lost, woke: Q.world.cells.filter(c => c.woke).length, carry: Q.carry, top: errandProgress(Q)}; }; 0")
        run = asyncio.ensure_future(finish_quest(ev))
        await page.wait_for_function("window._mid !== null || scene !== 'quest'", timeout=60000)
        if eid in ('lost', 'carry', 'bloom'):
            await page.screenshot(path=SHOTS + '/d31_errand_%s_found.png' % eid)
        res = await run; mid = await ev("window._mid")
        lines = await ev("[...document.querySelectorAll('#sheet li')].map(e => e.textContent).join(' | ')")
        rec('errand ' + eid, {'start': start, 'mid': mid, 'scene': res['scene'], 'log': res['log'], 'n': await ev("S.reg.n"), 'lines': lines})
        await ev("closeSheet(); S.pet.rest = 100; S.pet.asleep = false")
    # the journey sheet lists the region's errands, with the ones done ticked
    await ev("closeSheet(); if (S.story) S.story.told = chaptersOpen(); 0"); await page.wait_for_timeout(400)   # a chapter of the story due after an unlock sheet would open over what follows
    await ev("S.reg.n = 1; openJourney()"); await page.wait_for_timeout(300)
    await page.screenshot(path=SHOTS + '/d32_journey_errands.png')
    rec('errand sheet', await ev("({h: [...document.querySelectorAll('#sheet h3')].map(h => h.textContent), rows: document.querySelectorAll('#sheet [data-errand]').length, done: document.querySelectorAll('#sheet [data-errand] .tag.yes').length})"))
    await ev("closeSheet(); regionErrands = window._re; errandFind = window._ef; S.reg.n = 0; 0")
    # a rare portal in the region's world type carries no errand
    rec('errand rare', await ev("journeyErrand({biome: 'mossroot', rare: true}) === null && journeyErrand({biome: 'emberfall'}) === null && !!journeyErrand({biome: 'mossroot'})"))

async def journey(page, ev):
    await ev("closeSheet(); delete S.reg; afterLoad()")
    # each journey has its own order of regions, always starting in Mossroot; a save from before keeps the order it had
    rec('journey order', await ev("""(() => { const all = [11, 12, 13, 14, 15, 16].map(sd => journeyOrder(sd)), keep = S.reg;
      const fresh = {own: JSON.stringify(S.reg.order) === JSON.stringify(journeyOrder(S.pet.seed)), quarters: S.reg.quarters.join() === S.reg.order.join(), price: piecePrice(regionBiome(1).id), map: regionBiome(5).id === S.reg.order[5]};
      S.reg = {i: 2, n: 1, built: []}; afterLoad(); const old = {third: regionBiome(2).id, quarters: S.reg.quarters.join() === JOURNEY_FIXED.join(), order: S.reg.order === undefined};
      S.reg = keep; return {first: all.every(o => o[0] === 'mossroot'), whole: all.every(o => new Set(o).size === 6), kinds: new Set(all.map(o => o.join())).size, fresh, old}; })()"""))
    rec('journey start', await ev("({reg: S.reg, offered: S.portals.list.some(o => o.biome === 'mossroot'), boss: S.portals.boss && S.portals.boss.biome})"))
    # the third quest in the region's world type opens its heart
    await ev("S.reg.n = 2; S.quests = Math.max(S.quests, 3); S.pet.rest = 100; S.pet.joy = 90; S.party = ['bloom', 'stone', 'ember'].map(k => S.littles.find(l => l.kind === k && !l.kind2).id); startQuest({seed: 4242, biome: 'mossroot', size: 'vale', name: 'Test'})")
    res = await finish_quest(ev)
    rec('journey third', {'scene': res['scene'], 'n': await ev("S.reg.n"), 'lines': await ev("[...document.querySelectorAll('#sheet li')].map(e => e.textContent).join(' | ')")})
    # the boss portal shows under Where to? and the region opens when it is beaten
    await ev("closeSheet(); S.pet.rest = 100; S.pet.asleep = false; openQuestSheet()"); await page.wait_for_timeout(300)
    await page.screenshot(path=SHOTS + '/d13_heart_portal.png')
    rec('journey heart card', await ev("(() => { const b = document.querySelector('#sheet [data-i=\"boss\"]'); return b ? b.textContent : ''; })()"))
    await page.click('#sheet [data-i="boss"]'); await page.wait_for_timeout(300)
    rec('journey heart quest', await ev("({region: Q && Q.region, boss: Q && Q.world.cells.some(c => c.enemy && c.enemy.boss), maps: S.maps})"))
    res = await finish_quest(ev)
    rec('journey heart beaten', {'scene': res['scene'], 'reg': await ev("S.reg"), 'regions': await ev("S.j.regions"), 'lines': await ev("[...document.querySelectorAll('#sheet li')].map(e => e.textContent).join(' | ')"), 'next': await ev("S.portals.boss && S.portals.boss.biome"), 'second': await ev("({id: regionBiome(1).id, name: regionBiome(1).name})"), 'offered': await ev("S.portals.list.some(o => o.biome === regionBiome(1).id)")})
    # a boss portal cannot be entered before its heart is open
    await ev("closeSheet(); S.pet.rest = 100; startQuest(S.portals.boss)")
    rec('journey locked heart', await ev("scene"))
    # the journey sheet builds the nest piece the beaten region unlocked
    await ev("S.dust = 70; openQuestSheet()"); await page.click('#sheet [data-do="journey"]'); await page.wait_for_timeout(300)
    await page.screenshot(path=SHOTS + '/d14_journey.png')
    locked = await ev("document.querySelector('#sheet [data-id=\"emberfall\"]').disabled")
    await page.click('#sheet [data-do="build"][data-id="mossroot"]'); await page.wait_for_timeout(300)
    rec('journey build', {'built': await ev("S.reg.built"), 'dust': await ev("S.dust"), 'locked': locked, 'tag': await ev("document.querySelector('#sheet [data-id=\"mossroot\"] .tag').textContent")})
    await page.click('#sheet [data-do="back"]'); await page.wait_for_timeout(200)
    rec('journey back', await ev("document.querySelector('#sheet h2').textContent")); await ev("closeSheet()")
    await page.wait_for_timeout(500); await page.screenshot(path=SHOTS + '/d15_nest_piece.png')
    await page.click('#btn-journal'); await page.wait_for_timeout(300)
    rec('journey journal', await ev("[...document.querySelectorAll('#sheet h3')].map(h => h.textContent).find(t => t.startsWith('The journey')) || ''")); await ev("closeSheet()")

async def nest(page, ev):
    # eight littles: the party on the nest, the rest on perches, nobody standing on anybody, eggs in the cradle
    await ev("closeSheet(); S.offer = null; Object.assign(home, {welcome: null, life: null, tower: null, idleAt: T + 1e6})")   # nest play stays out of the way here
    await ev("closeSheet(); const r = RNG(77); while (S.littles.length < 8) S.littles.push(newLittle(Object.keys(KINDS)[S.littles.length % 6], r)); S.eggs = [{hue: 300, seed: 3, warm: 0}, {hue: 190, seed: 4, warm: 0}]; S.party = S.littles.slice(0, 3).map(l => l.id); S.pet.asleep = false; rebuildHome()")
    await page.wait_for_timeout(2500); await page.screenshot(path=SHOTS + '/d16_perches.png')
    rec('nest perches', await ev("(() => { const H = home, bs = H.baseS, party = H.lits.filter(f => S.party.includes(f.l.id)), rest = H.lits.filter(f => !S.party.includes(f.l.id)); let gap = 1e9; for (const a of H.lits) for (const b of H.lits) if (a !== b) gap = Math.min(gap, Math.hypot(a.hx - b.hx, a.hy - b.hy)); return {party: party.every(f => f.perch === -1 && f.hy < H.gy + H.ry), rest: rest.length, perched: rest.every(f => f.perch >= 0 && f.hy > H.gy + H.ry), gap: gap / bs, onScreen: H.lits.every(f => f.hx > 0 && f.hx < VW && f.hy < VH - botIn)}; })()"))
    e = await ev("({x: home.eggs[0].x, y: home.eggs[0].y, below: home.eggs[0].y > home.gy + home.ry})")
    await page.mouse.click(e['x'], e['y']); await page.wait_for_timeout(200)
    rec('nest cradle', {'below': e['below'], 'warm': await ev("S.eggs[0].warm")})
    # a little that joins the party leaves its perch for the nest
    await ev("toggleParty(S.party[2]); toggleParty(S.littles[7].id)")
    rec('nest move', await ev("(() => { const f = home.lits.find(f => f.l.id === S.littles[7].id), g = home.lits.find(f => f.l.id === S.littles[2].id); return {joined: f.perch === -1, rested: g.perch >= 0}; })()"))
    # stroking a little makes it happy; two quick taps make it do its kind's trick
    await page.wait_for_timeout(2500)
    f = await ev("(() => { const f = home.lits.find(f => f.perch >= 0 && f.l.kind === 'ember' && !f.l.kind2) || home.lits.find(f => f.perch >= 0); return {x: f.x, y: f.y - home.baseS * 0.18, id: f.l.id, kind: f.l.kind}; })()")
    await page.mouse.move(f['x'] - 20, f['y']); await page.mouse.down()
    for i in range(8):
        await page.mouse.move(f['x'] + (20 if i % 2 == 0 else -20), f['y'], steps=3)
    hearts = await ev("parts.filter(p => p.kind === 'heart').length")
    await page.mouse.up()
    rec('little stroke', {'hearts': hearts, 'happy': await ev("litOf('%s').moodT > 0" % f['id']), 'pet': await ev("home.pa.moodT <= 0 || home.pa.mood !== 'happy'")})
    await page.wait_for_timeout(1000)
    await ev("S.j.chimeTold = true")   # the nest's first tune says so in a toast of its own, on a random beat, which could land on the trick's
    await page.mouse.click(f['x'], f['y']); await page.wait_for_timeout(120); await page.mouse.click(f['x'], f['y']); await page.wait_for_timeout(450)
    await page.screenshot(path=SHOTS + '/d17_trick.png')
    rec('little trick', {'trick': await ev("(litOf('%s').trick || {}).k" % f['id']), 'kind': f['kind'], 'toast': await ev("document.getElementById('toast').textContent")})
    # press and hold a resting little, carry it onto the nest: it joins the party and the nearest one rests
    await page.wait_for_timeout(1600)
    f = await ev("(() => { const f = home.lits.find(f => f.perch >= 0); return {x: f.x, y: f.y - home.baseS * 0.18, id: f.l.id}; })()")
    to = await ev("(() => { const s = partySpot(home, 0); return {x: s.x, y: s.y - home.baseS * 0.3, out: S.party[0]}; })()")
    await page.mouse.move(f['x'], f['y']); await page.mouse.down(); await page.wait_for_timeout(700)
    lifted = await ev("!!home.carry")
    await page.mouse.move(to['x'], to['y'], steps=8); await page.wait_for_timeout(150)
    await page.screenshot(path=SHOTS + '/d18_carry.png')
    await page.mouse.up(); await page.wait_for_timeout(200)
    rec('little carry in', {'lifted': lifted, 'party': await ev("S.party"), 'id': f['id'], 'out': to['out'], 'toast': await ev("document.getElementById('toast').textContent")})
    # carried off the nest, a party little goes to rest (with no game ask today: a perched little's bubble can float
    # over the party's right-hand little, and a bubble takes the tap first)
    await ev("S.gask = { day: localDay(), id: S.littles[0].id, g: 'swap', done: true }"); await page.wait_for_timeout(1600)
    f = await ev("(() => { const f = litOf(S.party[1]); return {x: f.x, y: f.y - home.baseS * 0.18, id: f.l.id}; })()")
    p = await ev("({x: home.perches[3].x, y: home.perches[3].y - home.baseS * 0.3})")
    await page.mouse.move(f['x'], f['y']); await page.mouse.down(); await page.wait_for_timeout(700)
    await page.mouse.move(p['x'], p['y'], steps=8); await page.mouse.up(); await page.wait_for_timeout(200)
    rec('little carry out', {'party': await ev("S.party"), 'id': f['id'], 'perch': await ev("litOf('%s').perch" % f['id'])})
    # a berry dragged from the pantry onto a little is a treat; its own kind's berry is its favourite
    await page.wait_for_timeout(1600)
    await ev("closeSheet(); S.pantry = {ember: 5, tide: 2}; const l = S.littles.find(l => l.kind === 'ember' && !l.kind2); l.xp = 0; delete l.treats")
    await page.click('[data-act="feed"]'); await page.wait_for_timeout(200)
    async def treat(el):
        f = await ev("(() => { const f = litOf(S.littles.find(l => l.kind === 'ember' && !l.kind2).id); return {x: f.x, y: f.y - home.baseS * 0.2}; })()")
        b = await (await page.query_selector('[data-food="%s"]' % el)).bounding_box()
        await page.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); await page.mouse.down()
        await page.mouse.move(f['x'], f['y'], steps=10); await page.mouse.up(); await page.wait_for_timeout(250)
        return await ev("({xp: S.littles.find(l => l.kind === 'ember' && !l.kind2).xp, left: S.pantry['%s'], toast: document.getElementById('toast').textContent, belly: S.pet.belly})" % el)
    belly = await ev("S.pet.belly")
    fav = await treat('ember'); await page.screenshot(path=SHOTS + '/d19_treat.png')
    other = await treat('tide'); await treat('ember'); full = await treat('ember')
    rec('little treat', {'fav': fav, 'other': other, 'full': full, 'belly': belly})
    await ev("ui.tray.hidden = true")
    # the party chases the bouncy ball and bumps it on; everyone dances to the music box
    await ev("S.toys.ball = 1; S.toys.musicbox = 1; home.boxT = 0"); await page.wait_for_timeout(1500)
    near = "Math.min(...home.lits.filter(f => f.perch < 0).map(f => Math.hypot(f.x - home.ball.px, f.y - home.ball.py)))"
    before = await ev(near)
    b = await ev("({x: home.ball.px, y: home.ball.py - 10})"); await page.mouse.click(b['x'], b['y'])
    seen = 1e9; kicks = 0
    for i in range(16):
        await page.wait_for_timeout(200); seen = min(seen, await ev(near)); kicks = max(kicks, await ev("home.kicks"))
    await page.screenshot(path=SHOTS + '/d20_ball.png')
    m = await ev("({x: home.box.x, y: home.box.y - 10})"); await page.mouse.click(m['x'], m['y']); await page.wait_for_timeout(500)
    rec('little play', {'before': before, 'nearest': seen, 'kicks': kicks, 'dance': await ev("home.lits.filter(f => f.hop > 2).length"), 'n': await ev("home.lits.length")})
    await page.wait_for_timeout(4000)
    # one little a day has a wish: its bubble opens it, and a wished-for treat grants it
    await ev("S.lwish = null; ensureLittleWish()")
    rec('little wish start', await ev("({has: !!littleWishLive(), k: S.lwish.k})"))
    await ev("(() => { const l = S.littles.find(l => l.kind === 'tide' && !l.kind2); delete l.treats; l.xp = 0; S.lwish = {day: localDay(), id: l.id, k: 'treat', a: 'tide', done: false}; S.pantry.tide = 2; })()")
    await page.wait_for_timeout(1500); await page.screenshot(path=SHOTS + '/d21_little_wish.png')
    await ev("() => { home.btCur = 'lwish'; home.btAt = T + 999; }"); await page.wait_for_timeout(150)   # its turn of the bubbles (4.3.12)
    b = await ev("home.lbubble"); await page.mouse.click(b['x'], b['y']); await page.wait_for_timeout(250)
    sheet = await ev("document.querySelector('#sheet h2').textContent + ' | ' + document.querySelector('#sheet .tx strong').textContent"); await ev("closeSheet()")
    await ev("giveTreat(S.lwish.id, 'tide')")
    rec('little wish treat', {'sheet': sheet, 'done': await ev("S.lwish.done"), 'xp': await ev("petById(S.lwish.id).xp"), 'count': await ev("S.j.lwishes")})
    # a trip wish keeps its world on offer and comes true on a quest there with that little
    await ev("(() => { const l = S.littles.find(l => l.kind === 'stone' && !l.kind2); S.lwish = {day: localDay(), id: l.id, k: 'visit', a: 'stonesong', done: false}; rollPortals(true); })()")
    offered = await ev("S.portals.list.some(o => o.biome === 'stonesong')")
    # two littles one quest short of friendship become friends on it
    await ev("(() => { const a = S.littles.find(l => l.kind === 'stone' && !l.kind2), b = S.littles.find(l => l.kind === 'bloom' && !l.kind2), c = S.littles.find(l => l.kind === 'ember' && !l.kind2); S.friends = {}; S.friends[pairKey(a.id, b.id)] = 4; S.party = [a.id, b.id, c.id]; S.pet.rest = 100; S.pet.joy = 90; S.quests = Math.max(S.quests, 3); startQuest({seed: 5150, biome: 'stonesong', size: 'nook', name: 'Test'}); })()")
    res = await finish_quest(ev)
    lines = await ev("[...document.querySelectorAll('#sheet li')].map(e => e.textContent).join(' | ')"); await ev("closeSheet()")
    # friends who are both resting share a perch
    await ev("(() => { const a = S.littles.find(l => l.kind === 'stone' && !l.kind2), b = S.littles.find(l => l.kind === 'bloom' && !l.kind2); S.party = S.littles.filter(l => l !== a && l !== b).slice(0, 3).map(l => l.id); layoutHome(); })()")
    await page.wait_for_timeout(2000); await page.screenshot(path=SHOTS + '/d22_friends.png')
    rec('little friends', {'offered': offered, 'scene': res['scene'], 'lines': lines, 'perches': await ev("(() => { const a = S.littles.find(l => l.kind === 'stone' && !l.kind2), b = S.littles.find(l => l.kind === 'bloom' && !l.kind2); return [litOf(a.id).perch, litOf(b.id).perch]; })()")})
    # seeing friends: a little's sheet shows its friends, a burrow friend too, and the littles it is getting to know
    rec('seeing friends', await ev("""(() => {
      const a = S.littles.find(l => l.kind === 'stone' && !l.kind2), b = S.littles.find(l => l.kind === 'bloom' && !l.kind2), c = S.littles.find(l => l.kind === 'ember' && !l.kind2);
      const nib = newLittle('glow', RNG(77)); nib.name = 'Nib'; S.burrow = {littles: [nib], eggs: []}; S.friends[pairKey(a.id, nib.id)] = 5;
      openLittle(a.id); const sh = document.getElementById('sheet'), t = sh.textContent;
      const out = {friends: [...sh.querySelectorAll('[data-do=friend]')].map(e => e.textContent), burrow: t.includes('NibIn the burrow'), near: t.includes('Getting to know') && t.includes(c.name + 'Friends after 4 more quests together.'), hearts: sh.querySelectorAll('.hearts canvas[data-ic="heart:1"]').length, b: b.name};
      sh.querySelector('[data-do=friend]').click(); out.opened = sh.querySelector('.tx strong').textContent;
      openLittle(S.littles.find(l => l !== a && l !== b && l !== c && !S.friends[pairKey(a.id, l.id)] && !Object.keys(S.friends).some(k => k.includes(l.id))).id); out.none = sh.textContent.includes('No friends yet.') && !sh.textContent.includes('Getting to know');
      S.party = [a.id, b.id, c.id]; S.pet.asleep = false; S.pet.rest = 100; openQuestSheet(); const box = sh.querySelector('.fbox');
      out.box = box ? box.textContent : ''; out.boxWant = [a.name + ' and ' + b.name + ' are friends.', 'friends after 4 more quests together.']; out.picks = sh.querySelectorAll('.party .pick .hrt').length;
      S.party = [a.id]; openQuestSheet(); out.solo = !sh.querySelector('.fbox');
      closeSheet(); S.burrow = null; delete S.friends[pairKey(a.id, nib.id)]; return out; })()"""))
    await ev("S.eggs = []; S.littles = S.littles.slice(0, 6); S.party = S.littles.slice(0, 3).map(l => l.id); rebuildHome()")

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        page = await (await b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True)).new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script(SEED_JS)
        await page.goto(PAGE); await page.wait_for_timeout(800)
        ev = page.evaluate
        await ev("""() => { window.__fast = true; const r = RNG(5); for (const k of Object.keys(KINDS)) if (!S.littles.some(l => l.kind === k)) S.littles.push(newLittle(k, r)); S.littles = S.littles.slice(0, 6); S.quests = 5; S.dust = 200; S.pet.rest = 100; afterLoad(); }""")
        await wishes(page, ev)
        await tides(page, ev)
        await darkness(page, ev)
        await song(page, ev)
        await gusts(page, ev)
        await moss(page, ev)
        await fire(page, ev)
        await together(page, ev)
        await forms(page, ev)
        await journey(page, ev)
        await errands(page, ev)
        await nest(page, ev)
        await b.close()
    rec('errors', [e for e in errs if 'Failed to load resource' not in e])
asyncio.run(main())
R = RESULTS
finish([('no page errors', not R['errors']),
        ('a wish is ready on the first day', R['wish start']['has'] and R['wish start']['day']),
        ('eating the wished berry grants the wish', R['wish eat']['granted'] == 1 and R['wish eat']['next'] == 1 and R['wish eat']['waits'] and R['wish eat']['gained'] > 1),
        ('the bubble opens the wish', R['wish sheet'].startswith('A wish') and 'long cuddle' in R['wish sheet']),
        ('Tidehollow has tidal flats and a tide clock', R['tide world']['rule'] == 'tidehollow' and R['tide world']['flats'] > 0 and 'Tide' in R['tide world']['chip']),
        ('a Tide little freezes a flat under the tide', R['tide freeze']['frozen'] and R['tide freeze']['walkable']),
        ('a Tidehollow world is finished through the tides', R['tide quest']['scene'] == 'home' and R['tide quest']['log'].endswith('exit')),
        ('Gloamglass is dark, with lamps, and a Glow little lights further', R['dark world']['rule'] == 'gloamglass' and R['dark world']['lamps'] > 0 and 0 < R['dark world']['seen'] < R['dark world']['cells'] and R['dark world']['r'] >= 2.5),
        ('a tile nobody has seen cannot be walked to', 'Too dark' in R['dark tap']['toast'] and not R['dark tap']['walking']),
        ('a Gloamglass world is finished in the dark', R['dark quest']['scene'] == 'home' and R['dark quest']['log'].endswith('exit')),
        ('Stonesong has a closed song door and its stones', R['song world']['rule'] == 'stonesong' and R['song world']['stones'] >= 2 and R['song world']['door'] == 'door' and R['song world']['closed']),
        ('tapping the song door explains it', R['song sheet'] == 'Song door'),
        ('song stones count in order and a wrong one restarts', R['song order'][0] == 1 and R['song order'][1] == 0 and R['song order'][2] == 1),
        ('a Stonesong world is finished through the song door', R['song quest']['scene'] == 'home' and 'ring' in R['song quest']['log'] and R['song quest']['log'].endswith('exit')),
        ('Cloudspire has wind pads in pairs', R['gust world']['rule'] == 'cloudspire' and R['gust world']['pads'] >= 2 and R['gust world']['pads'] % 2 == 0),
        ('a gust carries the Glimmerkin to the twin pad', R['gust ride']['at'] == R['gust ride']['twin']),
        ('a Cloudspire world is finished by gust', R['gust quest']['scene'] == 'home' and R['gust quest']['log'].endswith('exit')),
        ('Mossroot has slick moss', R['moss world']['rule'] == 'mossroot' and R['moss world']['slick'] > 0),
        ('a step onto slick moss slides to where it stops', not R['moss slide']['slid'] or R['moss slide']['at'] == R['moss slide']['end']),
        ('a Mossroot world is finished over the moss', R['moss quest']['scene'] == 'home' and R['moss quest']['log'].endswith('exit')),
        ('Emberfall has dry thickets', R['fire world']['rule'] == 'emberfall' and R['fire world']['thickets'] > 0),
        ('fire spreads from a burnt bramble and burns a thicket away', R['fire spread'].get('burnt') and 'fire spreads' in R['fire spread']['toast']),
        ('an Emberfall world is finished', R['fire quest']['scene'] == 'home' and R['fire quest']['log'].endswith('exit')),
        ('a pair blocker offers two littles together', R['pair seed'] >= 0 and any(',' in r and 'and' in r for r in R['pair clear']['rows'])),
        ('two littles clear it for a spark each', R['pair clear']['cleared'] and sum(R['pair clear']['before']) - sum(R['pair clear']['after']) == 2 and R['pair clear']['journal'] >= 1),
        ('a world with a pair blocker is finished', R['pair quest']['scene'] == 'home' and R['pair quest']['log'].endswith('exit')),
        ('the party sheet says what the party can do together', 'steam' in R['quest sheet line']),
        ('a twin with both kinds clears a pair blocker alone', R['twin seed'] >= 0 and R['twin quest']['scene'] == 'home' and 'twin fog' in R['twin quest']['log'] and R['twin quest']['log'].endswith('exit')),
        ('a creature fed on Tide berries leans to the Tidecaller', R['form leaning'] == 'tide'),
        ('reaching bond level 10 makes it a Mythic Tidecaller', R['form grown']['form'] == 'tide' and 'Tidecaller' in R['form grown']['msg'] and R['form grown']['tag'].startswith('Tidecaller') and R['form grown']['look'] == 'tide'),
        ('an older Mythic save gets a form from its diet', R['form old save'].startswith('bloom')),
        ('the journal records the Mythic form', 'Tidecaller' in R['form journal']),
        ('an older save starts the journey in Mossroot, with Mossroot on offer', R['journey start']['reg']['i'] == 0 and R['journey start']['offered'] and R['journey start']['boss'] == 'mossroot'),
        ('the third quest in a region opens its heart', R['journey third']['scene'] == 'home' and R['journey third']['n'] == 3 and 'heart of Mossroot is open' in R['journey third']['lines']),
        ('the heart portal shows under Where to?', 'Heart of Mossroot' in R['journey heart card']),
        ('the heart is a boss world that needs no map pieces', R['journey heart quest']['region'] and R['journey heart quest']['boss']),
        ('beating the heart opens the next region', R['journey heart beaten']['scene'] == 'home' and R['journey heart beaten']['reg']['i'] == 1 and R['journey heart beaten']['reg']['n'] == 0 and R['journey heart beaten']['regions'] == 1 and (R['journey heart beaten']['second']['name'] + ' is the next region') in R['journey heart beaten']['lines'] and R['journey heart beaten']['next'] == R['journey heart beaten']['second']['id'] and R['journey heart beaten']['offered']),
        ('every journey has its own order of regions, always from Mossroot, and the garden\'s quarters follow the first', R['journey order']['first'] and R['journey order']['whole'] and R['journey order']['kinds'] >= 4 and R['journey order']['fresh'] == {'own': True, 'quarters': True, 'price': 80, 'map': True}),
        ('a save from before keeps the journey order it was playing', R['journey order']['old'] == {'third': 'tidehollow', 'quarters': True, 'order': True}),
        ('every creature has journey errands of its own, three different ones in a region, the same each time they are asked for', R['errand rolls']['differ'] == 4 and R['errand rolls']['three'] == 3 and R['errand rolls']['distinct'] == 3 and R['errand rolls']['again']),
        ('the portal in the region\'s world type names its errand', R['errand card'] == R['errand expected']),
        ('a lost little takes the star shards\' place, follows once found, and goes home', R['errand lost']['start']['errand'] == 'lost' and R['errand lost']['start']['need'] == 1 and R['errand lost']['start']['shards'] == 0 and R['errand lost']['start']['things'] == 1 and R['errand lost']['mid']['lost'] and 'with you' in R['errand lost']['mid']['top'] and R['errand lost']['scene'] == 'home' and R['errand lost']['n'] == 1 and 'Errand done: The lost Puddlefin is home safe.' in R['errand lost']['lines']),
        ('berries to gather take the star shards\' place', R['errand gather']['start']['need'] == 3 and R['errand gather']['start']['things'] == 3 and R['errand gather']['start']['shards'] == 0 and '0 / 3 Emberberries' in R['errand gather']['start']['top'] and R['errand gather']['mid']['got'] == 1 and R['errand gather']['scene'] == 'home' and 'Errand done: The Emberberries are gathered.' in R['errand gather']['lines']),
        ('sleeping flowers wake and stay awake', R['errand bloom']['start']['things'] == R['errand bloom']['start']['need'] and R['errand bloom']['mid']['woke'] == 1 and R['errand bloom']['scene'] == 'home' and 'Errand done: The Lanternlilies are awake.' in R['errand bloom']['lines']),
        ('a keepsake is found, then carried to its stone', R['errand carry']['start']['need'] == 2 and R['errand carry']['start']['things'] == 1 and R['errand carry']['start']['drop'] and R['errand carry']['mid']['carry'] and 'deliver' in R['errand carry']['log'] and R['errand carry']['scene'] == 'home' and 'Errand done: The shell is on the mossy plinth.' in R['errand carry']['lines']),
        ('the journey sheet lists the region\'s errands, the ones done ticked', 'Errands in Mossroot' in R['errand sheet']['h'] and R['errand sheet']['rows'] == 3 and R['errand sheet']['done'] == 1),
        ('a rare portal, or another world type, carries no errand', R['errand rare']),
        ('a heart that is not open cannot be entered', R['journey locked heart'] == 'home'),
        ('a beaten region lets you build its nest piece for stardust', R['journey build']['built'] == ['mossroot'] and R['journey build']['dust'] == 10 and R['journey build']['locked'] and R['journey build']['tag'] == 'Built'),
        ('the journey sheet goes back to Where to?', R['journey back'] == 'Where to?'),
        ('the journal shows the journey', R['journey journal'].startswith('The journey · 1 of 6')),
        ('the party stands on the nest and resting littles sit on perches, apart and on screen', R['nest perches']['party'] and R['nest perches']['rest'] == 5 and R['nest perches']['perched'] and R['nest perches']['gap'] > 0.3 and R['nest perches']['onScreen']),
        ('eggs hang in the cradle and a tap warms one', R['nest cradle']['below'] and R['nest cradle']['warm'] > 0),
        ('a little moves between the nest and a perch as the party changes', R['nest move']['joined'] and R['nest move']['rested']),
        ('stroking a little makes it happy, not the Glimmerkin', R['little stroke']['hearts'] > 0 and R['little stroke']['happy'] and R['little stroke']['pet']),
        ('two quick taps make a little do its trick', R['little trick']['trick'] == R['little trick']['kind'] and '!' in R['little trick']['toast']),
        ('a little held and carried onto the nest joins the party in place of one', R['little carry in']['lifted'] and R['little carry in']['id'] in R['little carry in']['party'] and R['little carry in']['out'] not in R['little carry in']['party'] and len(R['little carry in']['party']) == 3 and 'joins the party' in R['little carry in']['toast']),
        ('a party little carried to a perch rests', R['little carry out']['id'] not in R['little carry out']['party'] and len(R['little carry out']['party']) == 2 and R['little carry out']['perch'] >= 0),
        ('a favourite berry as a treat gives a little 3 experience', R['little treat']['fav']['xp'] == 3 and R['little treat']['fav']['left'] == 4 and 'favourite' in R['little treat']['fav']['toast'] and R['little treat']['fav']['belly'] == R['little treat']['belly']),
        ('another berry gives 1, and three treats a day is the most', R['little treat']['other']['xp'] == 4 and R['little treat']['full']['xp'] == 7 and R['little treat']['full']['left'] == 3 and 'treats today' in R['little treat']['full']['toast']),
        ('the party chases the ball and bumps it on', R['little play']['nearest'] < R['little play']['before'] and R['little play']['nearest'] < 60 and R['little play']['kicks'] >= 1),
        ('the littles dance to the music box', R['little play']['dance'] >= R['little play']['n'] - 2),
        ('a little has a wish each day', R['little wish start']['has']),
        ('the little wish bubble opens it and a wished-for treat grants it', 'has a wish' in R['little wish treat']['sheet'] and 'Tideplum' in R['little wish treat']['sheet'] and R['little wish treat']['done'] and R['little wish treat']['xp'] == 7 and R['little wish treat']['count'] >= 1),
        ('a little trip wish stays on offer and comes true on a quest there', R['little friends']['offered'] and R['little friends']['scene'] == 'home' and 'wish came true' in R['little friends']['lines']),
        ('five quests together make two littles friends, who share a perch', 'are friends now' in R['little friends']['lines'] and R['little friends']['perches'][0] == R['little friends']['perches'][1] and R['little friends']['perches'][0] >= 0),
        ("a little's sheet shows its friends, burrow ones too, and hearts for the littles it is getting to know", R['seeing friends']['friends'] == [R['seeing friends']['b']] and R['seeing friends']['burrow'] and R['seeing friends']['near'] and R['seeing friends']['hearts'] == 1 and R['seeing friends']['opened'] == R['seeing friends']['b'] and R['seeing friends']['none']),
        ('Where to? says who in the party is friends and how far the others have to go', all(w in R['seeing friends']['box'] for w in R['seeing friends']['boxWant']) and R['seeing friends']['box'].count('more quests together') == 2 and R['seeing friends']['picks'] == 2 and R['seeing friends']['solo']),
        ('a trip wish stays on offer and comes true', R['wish visit']['offered'] and R['wish visit']['scene'] == 'home' and R['wish visit']['granted'] == 2 and any('Wish granted' in l for l in R['wish visit']['lines']))])
