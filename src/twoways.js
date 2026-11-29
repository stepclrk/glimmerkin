/* ===== Two ways out (section 4.4.20): a quick portal near the start, and the far one that doubles the bright finish ===== */
const twoWaysOpen = () => unlocked('twoways');
function twoWaysStart(q) {
  if (!q.world.quick) return;
  if (!S.j.twoTold) { S.j.twoTold = 1; setTimeout(() => { if (Q === q && scene === 'quest') toast('Two ways out here: a quick portal near the start, and the far one. Both wake with the star shards. The far one doubles the bright finish.', 5200); }, 600); }
}
// stepping onto the quick portal: home if it is awake, or a word about it the first time while it sleeps
function quickStep(q, k) {
  if (!q.world.cells[k].quick) return false;
  if (q.loot.shards >= q.world.need) { q.quickWay = true; arriveExit(); return true; }
  if (!q.quickTold) { q.quickTold = true; toast('A quick way home. It wakes with the star shards, like the far portal, which doubles the bright finish.', 3600); }
  return false;
}
function drawQuick(c, X, Y, s, t, awake) {
  glow(c, X + s / 2, Y + s / 2, s * 0.5, 165, 80, 62, awake ? 0.4 : 0.22);
  c.save(); c.translate(X + s / 2, Y + s * 0.6); c.scale(0.74, 0.74); c.translate(-(X + s / 2), -(Y + s * 0.6));
  c.filter = 'hue-rotate(-70deg)'; drawPortal(c, X, Y, s, t, awake); c.restore();
}
// the far way in a world with two ways out pays its bright finish twice over
const farWay = q => !!q.world.quick && !q.quickWay;
