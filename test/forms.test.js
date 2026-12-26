// Checks the generator for the circles after circle one (4.2.6): 10,000 circles from 2,000 nests, five each. Every
// form can be learnt, no two forms in a circle look or are learnt alike, and no name comes twice in a nest or is unkind.
const C = require('../src/core.js');
const r = C.RNG(4242), PARTS = ['coat', 'head', 'back', 'aura'], ELS = C.ELS;
const fixed = new Set(C.CIRCLE_ONE.map(f => C.FORMS[f].name.toLowerCase()));
let fail = 0, circles = 0, forms = 0; const bad = (...a) => { fail++; if (fail < 12) console.log('FAIL', ...a); };
const kinds = {}, heads = {};
for (let t = 0; t < 2000; t++) {
  const seed = r.int(1, 2 ** 31 - 1), list = C.genCircles(seed, 6), names = new Set(), cnames = new Set();
  // the same nest always gets the same circles, and asking for fewer gives the same first ones
  if (JSON.stringify(C.genCircles(seed, 6)) !== JSON.stringify(list)) bad('not the same twice', seed);
  if (JSON.stringify(C.genCircles(seed, 3)) !== JSON.stringify(list.slice(0, 2))) bad('fewer circles differ', seed);
  for (const c of list) {
    circles++;
    if (!c.name || cnames.has(c.name)) bad('circle name', seed, c.n, c.name); cnames.add(c.name);
    if (c.forms.length !== 10) bad('not ten forms', seed, c.n);
    const hows = new Set();
    c.forms.forEach((f, i) => {
      forms++;
      if (f.id !== 'g' + c.n + '.' + i) bad('id', seed, f.id);
      const nm = f.name.toLowerCase();
      if (!/^[A-Z][a-z]+$/.test(f.name) || names.has(nm) || fixed.has(nm)) bad('name', seed, c.n, f.name); names.add(nm);
      if (C.GEN_AVOID.some(w => nm.includes(w))) bad('unkind name', seed, f.name);
      if (!f.text || / and $|^ and|undefined/.test(f.text)) bad('text', seed, f.name, f.text);
      for (const k of PARTS) if (!C.GEN_PARTS[k].includes(f.look[k])) bad('part', seed, f.name, k, f.look[k]);
      if (!(f.look.h1 >= 0 && f.look.h1 < 360 && f.look.h2 >= 0 && f.look.h2 < 360)) bad('hue', seed, f.name);
      // learnt with two different levers, each with a fair amount and, for berries and visits, a real kind
      if (f.how.length !== 2 || f.how[0].k === f.how[1].k) bad('levers', seed, f.name, JSON.stringify(f.how));
      for (const h of f.how) { const L = C.GEN_LEVERS[h.k];
        if (!L || !(h.n >= L.n[0] && h.n <= L.n[1])) bad('lever amount', seed, f.name, JSON.stringify(h));
        if ((h.k === 'berries' || h.k === 'visits') !== ELS.includes(h.el)) bad('lever kind', seed, f.name, JSON.stringify(h));
        kinds[h.k] = (kinds[h.k] || 0) + 1; }
      const key = f.how.map(h => h.k + (h.el || '')).join('+'); if (hows.has(key)) bad('learnt alike', seed, c.n, key); hows.add(key);
      heads[f.look.head] = (heads[f.look.head] || 0) + 1;
      // looks differ from every other form in the circle in at least two of the four parts
      c.forms.slice(0, i).forEach(o => { if (PARTS.filter(k => o.look[k] === f.look[k]).length > 2) bad('looks alike', seed, c.n, o.name, f.name); });
    });
  }
}
if (circles !== 10000) bad('circles', circles);
for (const k of Object.keys(C.GEN_LEVERS)) if (!kinds[k]) bad('lever never used', k);
for (const k of C.GEN_PARTS.head) if (!heads[k]) bad('head never used', k);
console.log({ circles, forms, levers: kinds, heads });
console.log(fail ? 'FAILED: ' + fail : 'ALL CHECKS PASSED');
process.exit(fail ? 1 : 0);
