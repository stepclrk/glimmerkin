/* ===== The Google Play app (section 5, The Google Play app) =====
   android/ is a small Android app that holds this same page and shows it in a WebView, served from inside the app at
   https://appassets.androidplatform.net/. Before the page runs it adds window.GlimmerkinApp, which sets APP
   (src/game.js). In the app there is no account and nothing is fetched from anywhere: the game plays as it does from a
   file:// page, with its save on the phone. The app does the few things a WebView cannot do by itself, through the
   methods on window.GlimmerkinApp:

   saveCopy(json) / loadCopy()   a copy of the save in the app's own files, which Android's backup carries to a new
                                 phone. The WebView's own storage is left out of the backup, so this copy is the one
                                 a restored phone starts from (loadLocal in src/game.js).
   savePicture(base64, name)     a picture or selfie into the phone's photos (src/keep.js). A download link does
                                 nothing in a WebView.
   setNotes(json) / askNotes()   notes from the nest, as an Android alarm and notification (src/notes.js).
   The back button: the app calls appBack() and closes itself only when it answers false. */
const appHas = name => APP && typeof window.GlimmerkinApp[name] === 'function';
function appCall(name, ...args) { if (!appHas(name)) return null; try { return window.GlimmerkinApp[name](...args); } catch (e) { return null; } }

/* The save copy: written a moment after the last change, and at once when the app goes out of view. */
let appKeepTimer = 0;
function appKeepNow() { clearTimeout(appKeepTimer); appKeepTimer = 0; if (S) appCall('saveCopy', JSON.stringify(S)); }
function appKeepSoon() { if (!appKeepTimer) appKeepTimer = setTimeout(appKeepNow, 2000); }
function appCopy() { const s = appCall('loadCopy'); return typeof s === 'string' && s ? s : null; }
if (APP) document.addEventListener('visibilitychange', () => { if (document.hidden) appKeepNow(); });

/* The back button: one step back, as src/back.js does on the hosted site. False at the bare nest, so the app closes. */
function appBack() {
  if (!S || typeof backBusy !== 'function' || !backBusy()) return false;
  unlockAudio(); backStep(); return true;
}

/* A picture into the phone's photos, in the Glimmerkin album. */
function appPicture(file) {
  const r = new FileReader();
  r.onload = () => {
    const ok = appCall('savePicture', String(r.result).split(',')[1] || '', file.name) === 'ok';
    toast(ok ? 'Saved to your photos, in the Glimmerkin album.' : 'The picture could not be saved. Try again.', 3200);
  };
  r.onerror = () => toast('The picture could not be saved. Try again.');
  r.readAsDataURL(file);
}

/* Asking Android for permission to show notes. The app answers at once when it can, or later through appNotesAnswer. */
let appNotesWait = null;
function appAskNotes() {
  const now = appCall('askNotes');
  if (now === 'granted') return Promise.resolve(true);
  if (now !== 'asking') return Promise.resolve(false);
  return new Promise(done => { appNotesWait = done; setTimeout(() => appNotesAnswer(false), 60000); });
}
function appNotesAnswer(yes) { const f = appNotesWait; appNotesWait = null; if (f) f(!!yes); }

/* Bring in a creature: a Keep a copy code from the website or another phone replaces the one on this phone. */
function readSaveCode(code) {
  const m = /^\s*GLIM1\.([A-Za-z0-9+/_=\s-]+)$/.exec(code || ''); if (!m) return null;
  try { const d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'))))); return validSave(d) && typeof d.savedAt === 'number' ? d : null; } catch (e) { return null; }
}
function openBringIn(why) {
  openSheet('<h2>Bring in a creature</h2><p>Paste a code from Keep a copy, made on the website or in the app on another phone. The creature in it takes the place of ' + esc(S.pet.name) + ' on this phone.</p>' +
    (typeof why === 'string' && why ? '<p class="dim" style="color:var(--lantern)">' + esc(why) + '</p>' : '') +
    '<textarea id="bring-code" rows="5" spellcheck="false" autocapitalize="none" placeholder="GLIM1.…" aria-label="Save code" style="user-select:text;-webkit-user-select:text"></textarea>' +
    '<div class="btns"><button class="btn main" data-do="next">Next</button><button class="btn" data-do="back">Back</button></div>', {
    back: openHelp,
    next: () => {
      const box = $('#bring-code'), code = box ? box.value : '', d = readSaveCode(code);
      if (!code.trim()) return openBringIn('Paste the code first. It starts with GLIM1.');
      if (!d) return openBringIn('That code could not be read. Copy the whole code again, from GLIM1. to the end, and paste it here.');
      openBringSure(d);
    }
  });
}
function openBringSure(d) {
  const line = x => esc(x.pet.name) + ', bond level ' + petLevel(x.pet.xp) + ', ' + (x.quests || 0) + (x.quests === 1 ? ' quest' : ' quests');
  openSheet('<h2>Bring in ' + esc(d.pet.name) + '?</h2><p>' + line(d) + ', saved ' + whenSaved(d.savedAt) + '.</p><p>It takes the place of ' + line(S) + '. ' + esc(S.pet.name) + ' is gone from this phone unless you keep a copy first.</p>' +
    '<div class="btns"><button class="btn main" data-do="yes">Bring in ' + esc(d.pet.name) + '</button><button class="btn" data-do="copy">Keep a copy of ' + esc(S.pet.name) + ' first</button><button class="btn" data-do="back">Back</button></div>', {
    back: () => openBringIn(''),
    copy: openExport,
    yes: () => { closeSheet(); S = d; afterLoad(); saveLocal(); appKeepNow(); location.reload(); }
  });
}
