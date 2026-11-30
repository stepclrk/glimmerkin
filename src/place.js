/* ===== Put things where you like (section 4.3.6) =====
   Press and hold a keepsake, a lantern or a wind chime in the nest, and it follows the finger along the place it
   belongs: a keepsake along the back rim of the nest, a lantern round the edge of the isle, a wind chime along the front
   rim. Let go and it stays there. Saved on each keepsake as `a` (its angle on the rim, in half turns), and in `place`:
   `lant` (degrees round the isle, by world type) and `chime` (across the front rim, from -0.9 to 0.9, by world type).
   Anything never moved keeps the place it always had. */
const LANT_ANG = [208, 252, 288, 332, 152, 28];      // where each world type's lantern stands, in degrees round the isle
const CHIME_DX = [-0.86, -0.52, -0.3, 0.3, 0.52, 0.86];   // where each world type's chime hangs across the front rim
const KEEP_RIM = [1.06, 1.94];                       // a keepsake stays on the back rim, in half turns
const CHIME_RIM = 0.9;
function ensurePlace() { if (!S.place || typeof S.place !== 'object') S.place = { lant: {}, chime: {} }; S.place.lant = S.place.lant || {}; S.place.chime = S.place.chime || {}; return S.place; }
const lantAng = i => { const v = S.place && S.place.lant[BIOMES[i].id]; return v === undefined ? LANT_ANG[i] : v; };
const chimeDx = i => { const v = S.place && S.place.chime[BIOMES[i].id]; return v === undefined ? CHIME_DX[i] : v; };
const keepAng = (k, i) => k.a !== undefined ? k.a : KEEP_ANG[i];
const MOVE_NAME = { keep: 'keepsake', lant: 'lantern', chime: 'wind chime' };
/* A press held on a keepsake, a lantern or a chime picks it up. */
function startMove(hit) {
  const H = home; H.moving = { k: hit.k, i: hit.i }; sfx('pick');
  toast('Move the ' + MOVE_NAME[hit.k] + ' ' + (hit.k === 'keep' ? 'along the back of the nest' : hit.k === 'lant' ? 'round the edge of the isle' : 'along the front of the nest') + ', and let go where you like.', 2800);
}
/* While held, it follows the finger along its place. */
function moveThing(pt) {
  const H = home, m = H.moving, G = H.nestGeo; if (!m || !G) return;
  if (m.k === 'keep') { const k = S.keeps[m.i]; if (!k) return; let a = Math.atan2((pt.y - G.ny) / G.nry, (pt.x - H.cx) / G.nrx) / Math.PI; if (a < 0) a += 2; if (a < 1) a = a < 0.5 ? 2 : 1; k.a = Math.round(clamp(a, KEEP_RIM[0], KEEP_RIM[1]) * 1000) / 1000; }
  else if (m.k === 'lant') { let d = Math.atan2((pt.y - H.gy) / (H.ry * 0.92), (pt.x - H.cx) / (H.rx * 0.95)) / D2R; if (d < 0) d += 360; ensurePlace().lant[BIOMES[m.i].id] = Math.round(d); }
  else if (m.k === 'chime') ensurePlace().chime[BIOMES[m.i].id] = Math.round(clamp((pt.x - H.cx) / H.rx, -CHIME_RIM, CHIME_RIM) * 100) / 100;
}
function endMove() { const H = home, m = H.moving; H.moving = null; if (!m) return; sfx('tinkle'); toast('The ' + MOVE_NAME[m.k] + ' stays there now.', 2000); save(); }
/* Where each lantern stands, for taps. */
function lanternAt(pt) { const H = home; if (!H.lantPos) return -1; for (let i = 0; i < 6; i++) { const p = H.lantPos[i]; if (p && Math.hypot(pt.x - p.x, pt.y - p.y) < 20) return i; } return -1; }
/* A soft ring round whatever is being moved. */
function drawMoving(c, H) {
  const m = H.moving; if (!m) return; const p = m.k === 'keep' ? H.keepPos && H.keepPos[m.i] : m.k === 'lant' ? H.lantPos && H.lantPos[m.i] : H.chimePos[m.i]; if (!p) return;
  c.save(); c.strokeStyle = 'rgba(255,233,160,' + (0.6 + 0.3 * Math.sin(T * 6)) + ')'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.arc(p.x, p.y, 18, 0, TAU); c.stroke(); c.restore();
}
