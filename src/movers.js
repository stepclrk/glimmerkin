/* ===== Things that move (section 4.4.19): a wandering gloom, a rolling boulder and a lost little =====
   All three are placed by the generator (moversFor in core.js) after the world is proven finishable. Here they move.
   Nothing moves while a sheet is open, a little is busy or the quest is over, so whatever was tapped stays where it is. */
const GLOOM_STEP = 1.05, ROLL_REST = 1.3, ROLL_TIME = 0.9, LOST_DUST = 10;
const movesOpen = () => unlocked('movers');
function moversStart(q) {
  const w = q.world;
  q.wand = w.cells.map((c, k) => c.enemy && c.enemy.walk ? k : -1).filter(k => k >= 0).map(k => ({ k, t: GLOOM_STEP }));
  q.rolls = (w.rollers || []).map((o, i) => ({ a: o.a, k: o.k, b: o.b, p: i % 2 ? 2 : 0, dir: i % 2 ? -1 : 1, t: ROLL_REST * (0.5 + i * 0.4), moving: false }));
  if (!q.wand.length) q.wand = null; if (!q.rolls.length) q.rolls = null;
  const told = S.j.moveTold, say = [];
  if (q.wand && !told.wander) { told.wander = 1; say.push('This gloom walks a short beat. Slip past while it is away, or send a little.'); }
  if (q.rolls && !told.roll) { told.roll = 1; say.push('A boulder rolls across the way. It never rolls onto you, so wait for it to pass.'); }
  if (w.lost && !told.lost) { told.lost = 1; say.push('A lost little is somewhere here. Find it and bring it through the portal.'); }
  say.forEach((m, i) => setTimeout(() => { if (Q === q && scene === 'quest') toast(m, 4200); }, 900 + i * 4500));
}
const moversHeld = q => q.busy || q.done || !ui.sheet.hidden || q.lits.some(f => f.busy);
// the tile the Glimmerkin stands on or is stepping onto: nothing moves into it
const petOn = (q, k) => k === q.py * q.world.W + q.px || k === q.goingTo;
function moversTick(q, dt) {
  const w = q.world, held = moversHeld(q);
  if (q.wand) for (const m of q.wand) {
    const e = w.cells[m.k].enemy; if (!e || !e.walk) continue;
    e.ox = (e.ox || 0) * Math.max(0, 1 - dt * 7); e.oy = (e.oy || 0) * Math.max(0, 1 - dt * 7);
    if (held || w.cells[m.k].shake) continue; m.t -= dt * (window.__fast ? 3 : 1); if (m.t > 0) continue; m.t = GLOOM_STEP;
    const B = e.walk, free = i => { if (i < 0 || i >= B.beat.length) return false; const k = B.beat[i], c = w.cells[k]; return !petOn(q, k) && !c.enemy && !(c.item && c.item.k === 'lost') && !rollerAt(q, k); };
    if (!free(B.i + B.dir)) B.dir = -B.dir; if (!free(B.i + B.dir)) continue;
    const to = B.beat[B.i + B.dir], [x0, y0] = qXY(m.k), [x1, y1] = qXY(to); B.i += B.dir;
    w.cells[m.k].enemy = null; w.cells[to].enemy = e; e.ox = x0 - x1; e.oy = y0 - y1; e.face = x1 !== x0 ? x1 - x0 : e.face; m.k = to;
  }
  if (q.rolls) for (const o of q.rolls) {
    if (o.moving) { o.p += o.dir * dt * 2 / ROLL_TIME * (window.__fast ? 3 : 1); if (o.p <= 0 || o.p >= 2) { o.p = o.p <= 0 ? 0 : 2; o.dir = -o.dir; o.moving = false; o.t = ROLL_REST; sfx('slide'); } continue; }
    if (held) continue; o.t -= dt * (window.__fast ? 3 : 1); if (o.t > 0) continue;
    if (petOn(q, o.k) || w.cells[o.k].enemy) { o.t = 0.3; continue; }   // never onto the Glimmerkin: it waits
    o.moving = true;
  }
}
// a boulder in the middle of the way (not in its hole)
const rollerAt = (q, k) => !!q.rolls && q.rolls.some(o => o.k === k && Math.abs(o.p - 1) < 0.75);
// before stepping onto a crossing, wait for the boulder to roll on (it never stops on the way)
async function rollWait(q, k) { for (let n = 0; n < 40 && rollerAt(q, k); n++) { await wait(0.08); if (Q !== q) return; } }
function wanderToast(q, k) { const c = q.world.cells[k]; if (c.enemy && c.enemy.walk) toast('The wandering gloom is in the way. Wait for it to turn, or send a little.', 2600); }
function drawHole(c, X, Y, s, t) {
  const cx = X + s / 2, cy = Y + s / 2; c.save();
  const g = c.createRadialGradient(cx, cy, s * 0.05, cx, cy, s * 0.4); g.addColorStop(0, 'rgba(8,4,16,.95)'); g.addColorStop(0.7, 'rgba(20,12,30,.75)'); g.addColorStop(1, 'rgba(20,12,30,0)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, s * 0.4, 0, TAU); c.fill(); c.restore();
}
function drawRoller(c, q, o, ts, t) {
  const [ax, ay] = qXY(o.a), [kx, ky] = qXY(o.k), [bx, by] = qXY(o.b), u = o.p <= 1 ? o.p : o.p - 1, x = o.p <= 1 ? lerp(ax, kx, u) : lerp(kx, bx, u), y = o.p <= 1 ? lerp(ay, ky, u) : lerp(ky, by, u);
  const cx = q.ox + (x + 0.5) * ts, cy = q.oy + (y + 0.56) * ts, r = ts * 0.32, inHole = Math.abs(o.p - 1) > 0.9, spin = o.p * Math.PI * 1.6;
  c.save(); c.globalAlpha = inHole ? 0.55 : 1;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(cx, cy + r * 0.85, r * 0.9, r * 0.25, 0, 0, TAU); c.fill();
  const g = c.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, '#b9a98f'); g.addColorStop(1, '#5d5146');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,30,24,.55)'; c.lineWidth = Math.max(1, ts * 0.03);
  for (let i = 0; i < 3; i++) { const a = spin + i * 2.1; c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.16, 0, TAU); c.stroke(); }
  c.restore();
}
// a wandering gloom's beat: faint footprints on the tiles it walks
function drawBeat(c, q, k, ts, t) {
  const e = q.world.cells[k].enemy; if (!e || !e.walk) return;
  c.save(); c.fillStyle = 'rgba(200,170,255,' + (0.16 + 0.06 * Math.sin(t * 2)) + ')';
  for (const b of e.walk.beat) { const [x, y] = qXY(b); c.beginPath(); c.ellipse(q.ox + (x + 0.38) * ts, q.oy + (y + 0.62) * ts, ts * 0.05, ts * 0.08, -0.3, 0, TAU); c.ellipse(q.ox + (x + 0.6) * ts, q.oy + (y + 0.48) * ts, ts * 0.05, ts * 0.08, 0.3, 0, TAU); c.fill(); }
  c.restore();
}
// a lost little, found: it follows like an errand's lost little and goes home through the portal
function lostFound(q, it, mx, my) {
  q.lost = { L: lookFor(it.el, it.seed || 1), x: q.px, y: q.py }; q.lostKid = it.el; floatText(mx, my - 10, 'Found you!', '#ffc2dc');
  burst(mx, my, 16, 340, { kind: 'heart', v: 110, size: 5, life: 0.9 }); sfx('chirp');
  toast('A lost ' + KINDS[it.el].species + '! It follows you now. Bring it through the portal and it will find its way home.', 4200);
}
