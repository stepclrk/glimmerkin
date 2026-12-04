# Drives the nest's song in a phone-sized headless browser: who sings which line, twins, grown-up echoes, the Mythic's
# tune, the card and Sing in Littles, the singers bobbing with notes, the chime stones hushing for it, the song starting by itself only when it can be
# heard, and nobody home.
import os, pathlib, tempfile, asyncio
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'dist' / 'index.html').as_uri()          # run `sh build.sh` first
CHROME = os.environ.get('CHROME_PATH')                   # optional: path to a Chrome/Chromium binary
SHOTS = os.environ.get('SHOTS_DIR', tempfile.gettempdir())
LAUNCH = dict(args=['--no-sandbox'], **({'executable_path': CHROME} if CHROME else {}))
SEED_JS = "(() => { let a = 8080; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()"
RESULTS = {}
def rec(label, value):
    print(label, value); RESULTS[label] = value; return value
def finish(checks):
    failed = [name for name, ok in checks if not ok]
    print('FAILED: ' + ', '.join(failed) if failed else 'ALL CHECKS PASSED')
    raise SystemExit(1 if failed else 0)
from playwright.async_api import async_playwright
TOAST = "document.getElementById('toast').textContent"

# littles of the kinds given; a trailing '+' makes one grown up; 'a/b' is a twin
SETUP = """(spec) => {
  closeSheet(); S.quests = 30; S.seen = UNLOCKS.map(u => u.id); S.news = NEWS_V; S.pet.asleep = false; S.offer = null; S.pet.xp = 0; S.pet.form = null;
  S.littles = spec.map((s, i) => { const grown = s.endsWith('+'), ks = s.replace('+', '').split('/'), l = newLittle(ks[0], RNG(500 + i), ks[1]); if (grown) l.xp = 99999; return l; });
  S.party = S.littles.slice(0, 3).map(l => l.id); scene = 'home'; setSceneUI(); rebuildHome(); stopSong(); home.songT = 999; save();
  return songSingers();
}"""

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
        # who sings: two Cinderkits count once, a twin sings both lines, a grown-up adds an echo
        rec('singers', await ev(SETUP, ['ember', 'ember', 'tide/glow', 'stone+']))
        rec('plan', await ev("(() => { const e = songPlan(songSingers()); const n = {}; e.forEach(x => { const k = x.k + (x.echo ? '+' : ''); n[k] = (n[k] || 0) + 1; }); return { n, last: e[e.length - 1].at }; })()"))
        rec('mythic', await ev("(() => { S.pet.xp = petNeed(10); const w = songSingers(); const n = songPlan(w).filter(e => e.k === 'kin').length; S.pet.xp = 0; return { tune: w.tune, n }; })()"))
        rec('lines', await ev("SONG_KINDS.map(k => [0, 1, 2, 3].reduce((n, b) => n + songLine(k, b).length, 0))"))
        # the card in Littles, and Sing
        await ev("openLittles()")
        rec('card', await ev("[...document.querySelectorAll('#sheet h3')].map(h => h.textContent).find(t => t.startsWith('The nest'))"))
        await page.screenshot(path=SHOTS + '/s1_card.png')
        await page.click('#sheet [data-do="song"]')
        await page.wait_for_function("!!home.song && ui.sheet.hidden")
        rec('sing', await ev("({ toast: %s, n: home.song.ev.length, songs: S.j.songs })" % TOAST))
        await page.wait_for_function("parts.some(p => p.kind === 'note')", timeout=6000)
        await page.wait_for_timeout(300); await page.screenshot(path=SHOTS + '/s2_singing.png')
        rec('notes', await ev("parts.filter(p => p.kind === 'note').length"))
        await page.wait_for_function("!home.song", timeout=20000)
        rec('ended', await ev("({ song: home.song, next: home.songT })"))
        # the chime stones hush while the song plays, and play again once it ends
        rec('hush', await ev("(() => { const rs = sfx, ra = AC, rd = S.chimes; let n = 0; sfx = k => { if (k === 'note') n++; }; AC = { state: 'running' }; S.sound = true; S.chimes = 4; home.tuneT = 0; startSong(true); for (let i = 0; i < 200; i++) nestMusic(0.05); const during = n; stopSong(); for (let i = 0; i < 200; i++) nestMusic(0.05); const after = n - during; sfx = rs; AC = ra; S.chimes = rd; return { during, after }; })()"))
        # by itself: never while it cannot be heard; once sound can be heard, when its time comes
        await ev("S.sound = false; home.songT = 0.2"); await page.wait_for_timeout(800)
        rec('unheard', await ev("({ song: !!home.song, hear: songCanHear() })"))
        await ev("S.sound = true; stopSong(); songCanHear = () => true; home.songT = 0.2"); await page.wait_for_function("!!home.song", timeout=4000)
        rec('heard', await ev("({ song: !!home.song, next: home.songT })"))
        await ev("stopSong(); S.pet.asleep = true; home.songT = 0.2"); await page.wait_for_timeout(800)
        rec('asleep', await ev("!!home.song"))
        await ev("S.pet.asleep = false; stopSong(); home.songT = 999")
        # the whole song
        await ev(SETUP, ['ember', 'tide', 'stone', 'bloom', 'gale', 'glow'])
        await ev("startSong(true)")
        rec('whole', await ev(TOAST))
        await ev("stopSong()")
        # nobody home
        rec('nobody', await ev("(() => { S.littles = []; S.party = []; rebuildHome(); const r = startSong(true); return { r, toast: %s }; })()" % TOAST))
        await b.close()
    R = RESULTS
    n = R['plan']['n']
    finish([
        ('singers', R['singers'] == {'kinds': ['stone', 'ember', 'tide', 'glow'], 'grown': ['stone'], 'tune': False}),
        ('each kind once', n.get('ember') == 16 and n.get('tide') == 32 and n.get('stone') == 12 and n.get('glow') == 8 and 'bloom' not in n and 'gale' not in n),
        ('no echo on the drum', 'stone+' not in n and not any(k.endswith('+') and k != 'stone+' for k in n)),
        ('four bars', 9 <= R['plan']['last'] < 9.6),
        ('the Mythic tune', R['mythic']['tune'] and R['mythic']['n'] == 17),
        ('every kind has a line', all(x > 0 for x in R['lines'])),
        ('card', R['card'] == 'The nest\'s song · 4 of 6 lines'),
        ('sing', '4 of the song\'s 6 lines' in R['sing']['toast'] and R['sing']['n'] > 50 and R['sing']['songs'] == 1),
        ('notes', R['notes'] > 0),
        ('stones hush', R['hush']['during'] == 0 and R['hush']['after'] > 0),
        ('ended', R['ended']['song'] is None and R['ended']['next'] > 170),
        ('not unheard', R['unheard'] == {'song': False, 'hear': False}),
        ('by itself', R['heard']['song'] and R['heard']['next'] > 170),
        ('not asleep', R['asleep'] is False),
        ('whole', 'every line' in R['whole']),
        ('nobody', R['nobody']['r'] is False and 'Nobody is home' in R['nobody']['toast']),
        ('no errors', not errs or print(errs)),
    ])
asyncio.run(main())
