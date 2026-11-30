/* ===== The glooms' cottage (section 4.4.28) =====
   Once the last chapter of the story of the glooms has been told (4.4.11), the glooms that were calmed move into a
   cottage of their own at the front of Glimmer village: a little lilac cottage, with up to three of them outside, the
   kinds most lately calmed, bobbing in the grass. Tap one and it says where it was met; tap the cottage for every kind
   that lives there. Saved in `village` as `gloomsTold` (the move has been told). */
const GCOT_AT = [0.14, 0.94];          // the cottage, as a fraction of the ground
const GCOT_GLOOMS = [[0.3, 0.92], [0.39, 0.97], [0.28, 0.995]];
const gcotOpen = () => villageOpen() && !!S.story && S.story.told >= CHAPTERS.length && (S.calmed || []).length > 0;
/* The kinds of calmed gloom living there, most lately calmed first. */
function gcotKinds() { const out = []; for (let i = (S.calmed || []).length - 1; i >= 0; i--) { const g = S.calmed[i].g; if (!out.includes(g) && GLOOMS[g]) out.push(g); } return out; }
function gcotLine() { if (!gcotOpen() || ensureVillage().gloomsTold) return ''; S.village.gloomsTold = 1; save(); return 'The glooms you calmed have moved into a cottage of their own, at the front of the village. Tap one to say hello.'; }
function gcotGloom(g) { const w = calmedWhere(g); sfx('chirp'); toast('A calmed ' + GLOOMS[g].name + (w ? ', met in ' + w : '') + '. It lives in the glooms\' cottage now, and its light is warm again.', 4000); }
function openGlooms() {
  const ks = gcotKinds();
  openSheet('<h2>The glooms\' cottage</h2><p class="dim">' + (S.j.calmed || 0) + ((S.j.calmed || 0) === 1 ? ' gloom' : ' glooms') + ' calmed in all. Each kind you have calmed has a room here.</p><div class="list">' + ks.map(g => '<div class="card"><canvas data-ic="calm:' + g + '" data-size="48"></canvas><span class="tx"><strong>' + esc(GLOOMS[g].name) + '</strong><small>' + (calmedWhere(g) ? 'Met in ' + esc(calmedWhere(g)) + '.' : 'Calmed on a quest.') + '</small></span></div>').join('') + '</div><div class="btns"><button class="btn main" data-do="ok">Close</button></div>', { ok: closeSheet });
}
/* The cottage and its glooms, for the village's drawing; taps by their spots. */
function gcotEnts(c, G, ents, s) {
  if (!gcotOpen()) return;
  const cx = G.x0 + G.w * GCOT_AT[0], cy = G.y0 + G.h * GCOT_AT[1], cs = s * 0.62; VL.spots.push({ kind: 'gcot', x: cx, y: cy - cs * 0.35, r: cs * 0.45 });
  ents.push({ y: cy, draw: () => { drawCottage(c, cx, cy, cs, 270, true); villageLabel(c, cx + cs * 0.3, cy - cs * 0.95, 'The glooms\' cottage'); } });
  gcotKinds().slice(0, GCOT_GLOOMS.length).forEach((g, i) => {
    const [fx, fy] = GCOT_GLOOMS[i], x = G.x0 + G.w * fx, y = G.y0 + G.h * fy, gs = s * 0.42; VL.spots.push({ kind: 'gloom', g, x, y: y - gs * 0.4, r: gs * 0.45 });
    ents.push({ y, draw: () => { glow(c, x, y - gs * 0.4, gs * 0.7, GLOOMS[g].hue, 80, 70, 0.25); drawCalm(c, { g }, x, y, gs, T + i * 1.3); } });
  });
}
