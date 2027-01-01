// The Android app on an emulator (CI's "Android app on a phone" job, through android/device-test.sh): the debug app
// installed and opened, its WebView driven over the DevTools protocol, and the phone itself asked through adb.
// Checks the game opens from inside the app with its typefaces and nothing fetched, the save copy in the app's files
// and a phone starting from it, a picture in the photos, the back button, and notes handed to the app.
// Needs: an emulator or phone on adb, the debug app built (android/app/build/outputs/apk/debug/app-debug.apk).
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const PKG = 'io.flokr.glimmerkin', HOME = 'https://appassets.androidplatform.net/index.html';
const SHOTS = process.env.SHOTS_DIR || tmpdir();
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RESULTS = {};
const rec = (label, value) => { console.log(label, JSON.stringify(value)); RESULTS[label] = value; return value; };

let ws = null, nextId = 1;
const waiting = new Map();
async function open() {
  adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity');
  let pid = '';
  for (let i = 0; i < 30 && !pid; i++) { try { pid = adb('shell', 'pidof', PKG).trim(); } catch (e) { await sleep(1000); } }
  adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid);
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { page = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(p => p.url === HOME); } catch (e) { }
    if (!page) await sleep(1000);
  }
  if (!page) throw new Error('The game page never showed up in the WebView.');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  ws.onmessage = m => { const d = JSON.parse(m.data); const f = waiting.get(d.id); if (f) { waiting.delete(d.id); f(d); } };
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
}
async function ev(expression) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  const d = await new Promise(r => waiting.set(id, r));
  if (d.result && d.result.exceptionDetails) throw new Error(expression + ': ' + d.result.exceptionDetails.text + ' ' + JSON.stringify(d.result.exceptionDetails.exception || ''));
  return d.result && d.result.result ? d.result.result.value : undefined;
}
async function until(expression, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await ev(expression)) return true; } catch (e) { } await sleep(500); }
  return false;
}
function close() { if (ws) ws.close(); ws = null; try { adb('forward', '--remove', 'tcp:9222'); } catch (e) { } }
const shot = name => writeFileSync(SHOTS + '/' + name, execFileSync('adb', ['exec-out', 'screencap', '-p']));
const runAs = (...a) => { try { return adb('shell', 'run-as', PKG, ...a); } catch (e) { return ''; } };
// Whether the app is the one on screen: the resumed activity, as the activity manager tells it.
const resumed = () => (adb('shell', 'dumpsys', 'activity', 'activities').split('\n').find(l => /ResumedActivity/.test(l)) || '').trim();
const focused = () => /io\.flokr\.glimmerkin/.test(resumed());

await open();
rec('game open', await until("typeof S !== 'undefined' && !!S && scene === 'home'", 90000));
await sleep(1500);
await ev("closeSheet(); ui.tray.hidden = true; S.pet.asleep = false; S.pet.rest = 100; updateHud(); true");
rec('app, not hosted', await ev("[APP, HOSTED]"));
await ev("Promise.all([document.fonts.load('800 16px Nunito', 'Glimmerkin'), document.fonts.load('16px \"Mystery Quest\"', 'Glimmerkin')]).then(() => true, () => false)");
rec('typefaces', await ev("[document.fonts.check('800 16px Nunito', 'Glimmerkin'), document.fonts.check('16px \"Mystery Quest\"', 'Glimmerkin')]"));
rec('typeface files', await ev("[...document.fonts].map(f => f.family + ' ' + f.status).concat(performance.getEntriesByType('resource').map(e => e.name.split('/').pop() + ' ' + (e.responseStatus || '')))"));
rec('fetched', await ev("performance.getEntriesByType('resource').map(e => e.name).filter(n => !n.startsWith('https://appassets.androidplatform.net/'))"));
rec('the internet refused', await ev("fetch('https://example.com/').then(() => 'reached', () => 'refused')"));
shot('android_nest.png');

// The save copy lands in the app's files.
await ev("S.pet.name = 'Bramble'; save(); true");
await sleep(4000);
rec('save copy', (() => { try { return JSON.parse(runAs('cat', 'files/save.json')).pet.name; } catch (e) { return null; } })());

// A picture goes to the photos.
await ev("keepPicture((c, w, h) => { c.fillStyle = '#c9f'; c.fillRect(0, 0, w, h); }, 100, 80, S.pet.name, Date.now()); true");
await until("ui.toast.textContent.includes('photos')", 8000);
rec('picture toast', await ev("ui.toast.textContent"));
rec('picture in photos', /glimmerkin-bramble/.test(adb('shell', 'content', 'query', '--uri', 'content://media/external/images/media', '--projection', '_display_name')));

// Notes: with permission given, a switch goes on and the list reaches the app.
adb('shell', 'pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS');
await ev("openNotes(''); true");
await ev("ui.sheet.querySelector('[data-k=today]').click(); true");
await until("!!notePrefs().today", 8000);
await sleep(3000);
rec('notes handed over', /today/.test(runAs('cat', 'shared_prefs/notes.xml')));
await ev("closeSheet(); true");

// The back button: closes the journal, then at the bare nest leaves the game.
await ev("openJournal(); true");
await sleep(800);
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
rec('back closes the journal', await until("ui.sheet.hidden", 5000));
rec('still in the app', focused());
await sleep(800);
rec('before the last back', await ev("({ busy: backBusy(), scene, sheet: ui.sheet.hidden ? null : (ui.sheet.querySelector('h2') || {}).textContent, tray: !ui.tray.hidden, room: home.room || 0 })"));
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
await sleep(2500);
rec('on screen after the last back', resumed());
rec('back at the nest leaves', !focused());
close();

// A restored phone: the WebView's storage gone, the app's copy kept (Android's backup brings back only that file).
adb('shell', 'am', 'force-stop', PKG);
runAs('rm', '-rf', 'app_webview');
await open();
await until("typeof S !== 'undefined' && !!S && scene === 'home'", 90000);
rec('restored from the copy', await ev("S.pet.name"));
shot('android_restored.png');
close();

const R = RESULTS, checks = [
  ['game open', R['game open'] === true],
  ['app flag', JSON.stringify(R['app, not hosted']) === '[true,false]'],
  ['typefaces', R['typefaces'] && R['typefaces'][0] && R['typefaces'][1]],
  ['nothing fetched', Array.isArray(R['fetched']) && R['fetched'].length === 0],
  ['internet refused', R['the internet refused'] === 'refused'],
  ['save copy', R['save copy'] === 'Bramble'],
  ['picture', R['picture in photos'] === true && /photos/.test(R['picture toast'])],
  ['notes', R['notes handed over'] === true],
  ['back closes', R['back closes the journal'] === true && R['still in the app'] === true],
  ['back leaves', R['back at the nest leaves'] === true],
  ['restored', R['restored from the copy'] === 'Bramble'],
];
const failed = checks.filter(([, ok]) => !ok).map(([n]) => n);
console.log(failed.length ? 'FAILED: ' + failed.join(', ') : 'ALL CHECKS PASSED');
process.exit(failed.length ? 1 : 0);
