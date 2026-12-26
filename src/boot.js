/* ===== Boot: sizing, input, frame loop ===== */
function measure() {
  const r = app.getBoundingClientRect(); VW = Math.max(280, r.width); VH = Math.max(360, r.height); DPR = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  wildHud();   // a wild world's map in the top panel, before the panel is measured
  topIn = ui.hud.offsetTop + ui.hud.offsetHeight; botIn = VH - ui.bar.offsetTop;
  ui.toast.style.top = (topIn + 10) + 'px';
  if (scene === 'bonus') layoutBonus(); else if (scene === 'quest') layoutQuest(); else if (scene !== 'garden' && scene !== 'village') layoutHome();
}
window.addEventListener('resize', measure);
const ptOf = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
let down = null, down2 = null;   // a second finger, in the nest only: two fingers puff the Glimmerkin up or curl it up
cv.addEventListener('pointerdown', e => { unlockAudio(); const p = ptOf(e);
  if (down && e.pointerId !== down.id) { if (scene === 'home' && !home.room && !down2 && !down.pinched) { down2 = { id: e.pointerId, x: p.x, y: p.y }; down.pinched = true; pinchStart(down, down2); } return; } down = { id: e.pointerId, x: p.x, y: p.y, moved: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (scene === 'home') homeDown(p); else if (scene === 'bonus') bonusDown(p); });
cv.addEventListener('pointermove', e => { const p0 = ptOf(e); if (down2 && e.pointerId === down2.id) { down2.x = p0.x; down2.y = p0.y; pinchMove(down, down2); return; }
  if (!down || e.pointerId !== down.id) return; const p = p0; if (down.pinched) { down.x = p.x; down.y = p.y; if (down2) pinchMove(down, down2); return; } down.moved += Math.hypot(p.x - down.x, p.y - down.y); down.x = p.x; down.y = p.y; if (scene === 'home') homeMove(p); else if (scene === 'bonus') bonusMove(p); });
const onUp = e => { if (down2 && e.pointerId === down2.id) { down2 = null; pinchEnd(); return; }
  if (!down || e.pointerId !== down.id) return; if (down.pinched) { down = null; if (down2) { down2 = null; pinchEnd(); } return; } const d = down; down = null; if (scene === 'home') homeUp(); else if (scene === 'bonus') bonusUp({ x: d.x, y: d.y }, d.moved < 14 && e.type === 'pointerup'); else if (d.moved < 14 && e.type === 'pointerup') { if (scene === 'garden') gardenTap({ x: d.x, y: d.y }); else if (scene === 'village') villageTap({ x: d.x, y: d.y }); else questTap({ x: d.x, y: d.y }); } };
cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

let lastMs = 0, statAcc = 0, saveAcc = 0;
function frame(ms) {
  const dt = Math.min(0.05, lastMs ? (ms - lastMs) / 1000 : 0.016); lastMs = ms; T += dt;
  stepAnims(dt);
  try { if (scene === 'garden' && GA) drawGarden(dt); else if (scene === 'village' && VL) drawVillage(dt); else if (scene === 'bonus' && BW) drawBonus(dt); else if (scene === 'quest' && Q) drawQuest(dt); else drawHome(dt); drawParts(ctx, dt); } catch (e) { if (!frame.err) { frame.err = true; console.error(e); } }
  try { backSync(); } catch (e) { } statAcc += dt; if (statAcc >= 1) { statAcc = 0; tickStats(); if (scene === 'home') { updateHud(); adventureMail(); offerConflict(); } saveAcc++; if (saveAcc >= 20) { saveAcc = 0; saveLocal(); } }
  requestAnimationFrame(frame);
}
function afterLoad() {
  S.eggs = S.eggs || []; S.away = S.away || []; if (S.sleep === undefined) S.sleep = null; if (!S.nbh || typeof S.nbh !== 'object') S.nbh = {}; if (!S.burrow) S.burrow = null; else { S.burrow.littles = S.burrow.littles || []; S.burrow.eggs = S.burrow.eggs || []; } S.pantry = S.pantry || {}; S.pet.diet = S.pet.diet || {}; S.quests = S.quests || 0; if (S.sound === undefined) S.sound = true;
  if (S.dust === undefined) S.dust = Math.round(S.pet.xp || 0); S.tools = S.tools || {}; S.charms = S.charms || {}; S.toys = S.toys || {}; S.decor = S.decor || []; S.chimes = S.chimes || 0; S.maps = S.maps || 0; S.pet.marks = S.pet.marks || []; S.pet.ate = S.pet.ate || {}; S.friends = S.friends || {}; ensureJourney(); ensureFamily(); ensureGarden(); ensureWardrobe(); ensureStory(); ensureVillage(); ensureRequests(); ensureBasket(); ensureBuilds();
  S.j = S.j || {}; for (const k of ['kinds', 'biomes', 'glooms', 'things']) S.j[k] = S.j[k] || {}; S.littles.forEach(l => kindsOf(l).forEach(k => { S.j.kinds[k] = true; })); S.j.book = S.j.book || {}; S.littles.concat(S.burrow ? S.burrow.littles : []).forEach(bookSeen); ensureIntro();
  if (stageOf(petLevel(S.pet.xp)) >= 3 && !S.pet.form) becomeMythic(S.pet);   // a Mythic from before forms existed
  if (S.pet.nine === undefined) S.pet.nine = false;
  if (S.pet.form && !S.pet.forms) { S.pet.forms = [S.pet.form]; S.pet.since = shiftMark(); }   // a Mythic from before form shifting (4.2.3) starts counting now
  S.elders.forEach(e => { if (e.form && !e.forms) e.forms = [e.form]; });
  S.formAt = S.formAt || {}; S.circles = S.circles || []; for (const k of ['qNight', 'qWeather', 'qFriends']) S.j[k] = S.j[k] || 0;   // circle one (4.2.4)
  if (S.pet.since && !S.pet.since.q) S.pet.since.q = { qNight: S.j.qNight, qWeather: S.j.qWeather, qFriends: S.j.qFriends };   // the heads-up one level before Mythic (4.2.2) has not been shown
  if (S.pet.since) for (const k of Object.values(LEVER_KEY)) if (S.pet.since.q[k] === undefined) S.pet.since.q[k] = leverNow(k);   // later circles (4.2.6) count trials and games from now
  circlesOpen();   // the forms of the circles open to this nest, into FORMS
  checkCrest();   // a family that already had all six forms gets the crest's gift, and the moment at start-up
  if (!S.road || typeof S.road !== 'object') S.road = { best: 0, runs: 0, worlds: 0 };   // the long road (4.4.33)
  if (!Array.isArray(S.trips)) S.trips = [];   // expeditions out (4.4.35)
  S.stickers = S.stickers || {}; S.stickerPages = S.stickerPages || 0;   // the sticker book (4.4.34)
  S.j.bonus = S.j.bonus || {}; S.j.toolTold = S.j.toolTold || {}; S.j.lockTold = S.j.lockTold || {}; S.sky = S.sky || []; S.j.games = S.j.games || {}; S.j.trials = S.j.trials || { tried: 0, won: 0, kinds: {} }; S.j.moveTold = S.j.moveTold || {}; S.j.twoTold = S.j.twoTold || 0; S.j.weatherTold = S.j.weatherTold || {}; S.j.crossTold = S.j.crossTold || {}; if (S.pot === undefined) S.pot = null; if (S.fair === undefined) S.fair = null; if (S.place === undefined) S.place = null; if (S.rooms === undefined) S.rooms = null; S.j.lostHome = S.j.lostHome || 0; if (S.gask === undefined) S.gask = null; playDefaults(); BW = null; partyLittles(); const away = tickStats(); ensureLittleWish(); ensureGameAsk(); rollPortals(); ensureWish(); checkHeir(false); Q = null; GA = null; VL = null; $('#q-bag').hidden = false; scene = 'home'; closeSheet(); setSceneUI(); rebuildHome(); updateHud(); return away;
}
function start(data) {
  const local = data && data.v === 1 && data.pet && data.littles ? data : loadLocal();
  fresh = !local; S = local || newGame(); loadStamp = S.savedAt || 0; const away = afterLoad(); paintIcons(document);
  setTimeout(() => toast(fresh ? 'This is ' + S.pet.name + '. Stroke it, feed it, then find a portal.' : away ? S.pet.name + ' missed you.' : S.pet.name + ' is glad to see you.', 4600), 500);
  if (!fresh) setTimeout(() => { if (scene === 'home' && ui.sheet.hidden && !introOnStart()) offerHomescreen(); }, 900);
  setTimeout(halloweenSheet, 5400);   // in Halloween week the ghost sheet turns up in the wardrobe
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure).catch(() => { });
  window.addEventListener('load', measure);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S) { saveLocal(); clearTimeout(cloudTimer); pushCloud(); } });
  initCloud(); requestAnimationFrame(frame);
}
window.__glim = { get S() { return S; }, get Q() { return Q; }, get BW() { return BW; }, startQuest, finishQuest, questTap, save, get GA() { return GA; }, enterGarden, goQuarter, leaveGarden, gardenTap, gardenView, growBeds };
try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S); } catch (e) { }
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
</script>
</body>
</html>
