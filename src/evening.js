/* ===== Evenings at the fire (section 4.4.27) =====
   From five in the evening until ten, the village gathers round the fire to sing. A tap on open ground is a beat: a
   ring spreads from it, a note sounds, and every elder and little by the fire sings it, with a note floating up from
   each. When the taps stop, the song ends. Eight taps or more in a steady beat make a proper song, and the first each
   evening lifts the Glimmerkin's Joy by 10. Saved in `village` as `sang` (the local day of the last proper song). */
const EVE = { FROM: 17, TO: 22, END: 1.6, STEADY: 0.35, SONG: 8, JOY: 10 };
const EVE_TUNE = [0, 2, 4, 2, 0, 4, 5, 4, 2, 0, 1, 2, 4, 7, 5, 4];
function eveHour() { return new Date().getHours(); }
const eveningNow = () => { const h = eveHour(); return h >= EVE.FROM && h < EVE.TO; };
/* Whether the taps, as times in seconds by the wall clock (not the frame clock, which a busy phone slows), keep a steady beat: every gap within EVE.STEADY of the middle one. */
function eveSteady(taps) {
  if (taps.length < 3) return false; const g = taps.slice(1).map((t, i) => t - taps[i]), m = g.slice().sort((a, b) => a - b)[Math.floor(g.length / 2)];
  return m > 0.12 && m < 1.5 && g.every(x => Math.abs(x - m) <= m * EVE.STEADY);
}
/* A tap on open ground in the evening: a beat. Returns whether it was taken as one. */
function eveningTap(pt) {
  if (!VL || !eveningNow()) return false; const E = VL.eve || (VL.eve = { taps: [], rings: [], sing: -9 });
  E.taps.push(nowMs() / 1000); E.rings.push({ x: pt.x, y: pt.y, t: 0 }); E.sing = T;
  sfx('note', CHIME_NOTES[EVE_TUNE[(E.taps.length - 1) % EVE_TUNE.length]]);
  for (const s of VL.spots) if (s.kind === 'elder' || s.kind === 'fire') floatText(s.x + rnd(-6, 6), s.y - 24, E.taps.length % 2 ? '♪' : '♫', hsl((E.taps.length * 47 + s.x) % 360, 85, 75));
  return true;
}
/* How high a singer lifts on the beat, for drawing. */
const eveLift = () => VL && VL.eve && T - VL.eve.sing < 0.3 ? Math.sin((T - VL.eve.sing) / 0.3 * Math.PI) * 6 : 0;
/* Each frame in the village: the rings, and the end of a song once the taps stop. */
function eveningTick(c, dt) {
  const E = VL && VL.eve; if (!E) return;
  E.rings = E.rings.filter(r => (r.t += dt) < 0.9);
  for (const r of E.rings) { c.strokeStyle = 'rgba(255,240,200,' + (0.8 * (1 - r.t / 0.9)) + ')'; c.lineWidth = 2.5; c.beginPath(); c.arc(r.x, r.y, 10 + r.t * 60, 0, TAU); c.stroke(); }
  if (!E.taps.length || nowMs() / 1000 - E.taps[E.taps.length - 1] < EVE.END) return;
  const n = E.taps.length, steady = eveSteady(E.taps), v = ensureVillage(), day = localDay(); E.taps = [];
  if (n >= EVE.SONG && steady) {
    if (v.sang !== day) { v.sang = day; S.pet.joy = clamp(S.pet.joy + EVE.JOY, 0, 100); S.j.songs = (S.j.songs || 0) + 1; sfx('win'); updateHud(); save(); toast('The whole village sings with you, right in time. ' + S.pet.name + '\'s Joy goes up by ' + EVE.JOY + '.', 4200); }
    else toast('Another song round the fire. The village sings with you again tomorrow evening.', 3600);
  } else if (n >= 3) toast('The village sings along. Keep a steady beat for eight taps or more for a proper song.', 3800);
}
/* The line for the village on arriving in the evening, or ''. */
const eveningLine = () => eveningNow() ? (ensureVillage().sang === localDay() ? '' : 'It is evening, and the village is gathered at the fire. Tap a beat on the ground and they sing along.') : '';
