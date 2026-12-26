'use strict';
/* ===== Core: RNG, data tables, world generator, pathing (no DOM) ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function RNG(seed) {
  const f = mulberry(seed >>> 0);
  return {
    f,
    int: (a, b) => a + Math.floor(f() * (b - a + 1)),
    pick: arr => arr[Math.floor(f() * arr.length)],
    chance: p => f() < p,
    shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  };
}

const EL_HUE = { ember: 14, tide: 200, stone: 262, bloom: 118, gale: 170, glow: 48 };
const ELS = Object.keys(EL_HUE);
const BERRY = { ember: 'Emberberry', tide: 'Tideplum', stone: 'Pebblenut', bloom: 'Mossfig', gale: 'Cloudpuff', glow: 'Glowdrop' };

const KINDS = {
  ember: { does: 'Burns bramble walls', label: 'Ember', species: 'Cinderkit', hue: [6, 30], clears: 'bramble', verb: 'Burn', perk: 'Fierce', perkText: 'Fights cost 1 spark less.' },
  tide: { does: 'Freezes deep pools', label: 'Tide', species: 'Puddlefin', hue: [186, 214], clears: 'water', verb: 'Freeze', perk: 'Dewbringer', perkText: 'Dewdrops restore 2 sparks instead of 1.' },
  stone: { does: 'Smashes boulders', label: 'Stone', species: 'Pebblit', hue: [248, 278], clears: 'boulder', verb: 'Smash', perk: 'Sturdy', perkText: 'Carries one extra spark.' },
  bloom: { does: 'Bridges chasms', label: 'Bloom', species: 'Sproutling', hue: [96, 140], clears: 'chasm', verb: 'Bridge', perk: 'Forager', perkText: 'Every berry it travels with counts double.' },
  gale: { does: 'Scatters storm clouds', label: 'Gale', species: 'Zephyrmoth', hue: [158, 180], clears: 'storm', verb: 'Scatter', perk: 'Flier', perkText: 'Fetches anything in sight, even from islets.' },
  glow: { does: 'Dispels shadow veils', label: 'Glow', species: 'Lanternbug', hue: [40, 56], clears: 'shadow', verb: 'Dispel', perk: 'Seer', perkText: 'Marks what stands between you and the portal.' }
};
const OBST = {
  bramble: { name: 'Bramble wall', by: 'ember', text: 'Thorns as thick as your tail. Fire would clear them.' },
  water: { name: 'Deep pool', by: 'tide', text: 'Too deep to wade. Frozen, it would hold.' },
  boulder: { name: 'Boulder', by: 'stone', text: 'It has not moved in a thousand years. Yet.' },
  chasm: { name: 'Chasm', by: 'bloom', text: 'A long way down. A vine bridge would cross it.' },
  storm: { name: 'Storm cloud', by: 'gale', text: 'A sulking thunderhead. A stiff breeze would shift it.' },
  shadow: { name: 'Shadow veil', by: 'glow', text: 'Darkness you could cut with a spoon. Light dissolves it.' }
};
const OB_TYPES = Object.keys(OBST);
/* Blockers that take two littles working together: one of each kind, or one twin with both kinds. */
const PAIRS = {
  fog: { name: 'Fog bank', pair: ['ember', 'tide'], skill: 'Steam', text: 'Cold fog that will not shift. Ember and Tide together make steam that lifts it.', home: ['tidehollow', 'emberfall'] },
  ruin: { name: 'Root-bound stones', pair: ['stone', 'bloom'], skill: 'Uproot', text: 'Old stones knotted with roots. Bloom loosens the roots while Stone heaves the stones aside.', home: ['mossroot', 'stonesong'] },
  crystal: { name: 'Singing crystal', pair: ['gale', 'glow'], skill: 'Shatter', text: 'A crystal wall that hums. Glow makes it ring and a Gale gust shatters it.', home: ['gloamglass', 'cloudspire'] }
};
const PAIR_OBS = Object.keys(PAIRS);
for (const k of PAIR_OBS) OBST[k] = Object.assign({ by: null }, PAIRS[k]);
/* Locks (4.4.10): a blocker on the way that only a tool opens, found only in a locked world. They are added after
   OB_TYPES is taken, so no other world ever rolls one. The scare-bell's lock is a giant gloom, asleep on the way. */
const LOCKS = { seed: 'wide', key: 'moonlock', bell: 'giant' };
const LOCK_TOOLS = Object.keys(LOCKS);
/* What each lock is, and how its tool opens it: said on a locked world's card and on the card the first time each lock is met. */
const LOCK_SAY = {
  seed: { name: 'wide chasm', how: 'Too wide for any little to cross, not even a flier. Plant a bridge seed at its edge and a vine bridge grows across.' },
  key: { name: 'double moon gate', how: 'No little can open it. A moon key turns its moon lock and both gates swing open.' },
  bell: { name: 'giant sleeping gloom', how: 'Far too big for any little to chase off. Ring a scare-bell and it wakes and runs.' }
};
OBST.wide = { name: 'Wide chasm', by: null, lock: 'seed', text: 'Too wide for any little to cross, even a flier. A bridge seed grows across it.' };
OBST.moonlock = { name: 'Double moon gate', by: null, lock: 'key', text: 'Two tall stone gates, sealed together by a moon lock. Only a moon key turns it.' };
const canClear = (ob, kinds) => OBST[ob].pair ? OBST[ob].pair.every(k => kinds.has(k)) : kinds.has(OBST[ob].by);
/* Each gloom is weak to one kind of little and scares another, whose littles will not go near it. Every kind is
   scared of exactly one gloom. */
const GLOOMS = [
  { name: 'Cinder Gloom', weak: 'tide', scares: 'bloom', hue: 12 },
  { name: 'Bog Gloom', weak: 'ember', scares: 'stone', hue: 150 },
  { name: 'Gust Gloom', weak: 'stone', scares: 'glow', hue: 185 },
  { name: 'Rock Gloom', weak: 'bloom', scares: 'ember', hue: 268 },
  { name: 'Thorn Gloom', weak: 'gale', scares: 'tide', hue: 95 },
  { name: 'Shade Gloom', weak: 'glow', scares: 'gale', hue: 300 }
];
const BIOMES = [
  { id: 'mossroot', name: 'Mossroot', el: 'bloom', bg: ['#0b211d', '#17392c'], fl: [128, 26, 33], wall: 'tree', wc: [150, 42, 24], accent: [78, 80, 62], nouns: ['Thicket', 'Glade', 'Burrow', 'Fernway'] },
  { id: 'emberfall', name: 'Emberfall', el: 'ember', bg: ['#241012', '#4a1d14'], fl: [20, 24, 31], wall: 'basalt', wc: [8, 16, 17], accent: [24, 100, 58], nouns: ['Cinderpath', 'Kiln', 'Ashfields', 'Forge-garden'] },
  { id: 'tidehollow', name: 'Tidehollow', el: 'tide', bg: ['#061f2c', '#0e3d4b'], fl: [176, 28, 37], wall: 'coral', wc: [342, 52, 56], accent: [172, 80, 64], nouns: ['Lagoon', 'Shallows', 'Reef', 'Grotto'] },
  { id: 'cloudspire', name: 'Cloudspire', el: 'gale', bg: ['#2a2352', '#74466f'], fl: [252, 30, 66], wall: 'cloud', wc: [285, 45, 90], accent: [44, 95, 74], nouns: ['Stairs', 'Roost', 'Skyfields', 'Belfry'] },
  { id: 'gloamglass', name: 'Gloamglass', el: 'glow', bg: ['#0d0a26', '#241b4c'], fl: [246, 28, 27], wall: 'crystal', wc: [268, 70, 62], accent: [48, 100, 70], nouns: ['Caverns', 'Mirror-maze', 'Geode', 'Vault'] },
  { id: 'stonesong', name: 'Stonesong', el: 'stone', bg: ['#1b1820', '#393240'], fl: [34, 13, 39], wall: 'menhir', wc: [255, 10, 46], accent: [36, 95, 62], nouns: ['Barrows', 'Circle', 'Cairns', 'Causeway'] }
];
const ADJ = ['Whispering', 'Humming', 'Drowsy', 'Hidden', 'Tumbling', 'Gilded', 'Upside-down', 'Lantern-lit', 'Hiccuping', 'Sleepwalking', 'Thrice-folded', 'Wandering', 'Half-remembered', 'Singing'];
/* Deeper worlds: a later generation's worlds hold more. DEEP[d] for depth d (0 for the first generation, at most 2):
   the most blockers on the way to the portal, the chance of a gloom on it, and the most hearts a boss has. */
const DEEP = [{ gates: 5, foe: 0.45, hearts: 4 }, { gates: 6, foe: 0.6, hearts: 5 }, { gates: 7, foe: 0.75, hearts: 6 }];
const SIZES = {
  nook: { W: 5, H: 7, label: 'Nook', need: 2 },
  vale: { W: 7, H: 7, label: 'Vale', need: 3 },
  realm: { W: 7, H: 9, label: 'Realm', need: 3 },
  wild: { W: 9, H: 13, label: 'Wild world', need: 4 }   // bigger than the screen: the view follows the Glimmerkin (4.4.18)
};

/* Shaped worlds (4.4.30): the same maze, grown inside an outline that is not a rectangle. `in` says which tiles belong to
   the shape; everything else is open air. Rooms sit on the even tiles, as in every world, so each outline here keeps
   every room joined to its neighbours. `like` is the plain size the shape goes by for counts that depend on size. */
const SHAPES = {
  round: { W: 9, H: 9, label: 'Round', need: 3, like: 'realm', text: 'a round world, with no corners to hide in', in: (x, y) => (x - 4) * (x - 4) + (y - 4) * (y - 4) <= 20 },
  ring: { W: 9, H: 9, label: 'Ring', need: 3, like: 'realm', text: 'a ring round a lake, with two ways round', in: (x, y) => (x - 4) * (x - 4) + (y - 4) * (y - 4) <= 20 && Math.max(Math.abs(x - 4), Math.abs(y - 4)) > 1 },
  hourglass: { W: 9, H: 9, label: 'Hourglass', need: 3, like: 'vale', text: 'two halves joined by one narrow neck', in: (x, y) => Math.abs(x - 4) <= Math.abs(y - 4) },
  diamond: { W: 9, H: 9, label: 'Diamond', need: 2, like: 'nook', text: 'a small diamond, widest in the middle', in: (x, y) => Math.abs(x - 4) + Math.abs(y - 4) <= 5 },
  peak: { W: 9, H: 11, label: 'Peak', need: 3, like: 'vale', text: 'a peak, wide at the foot and one tile at the top', in: (x, y) => Math.abs(x - 4) <= Math.floor((y + 2) * 0.4) }
};
const SHAPE_IDS = Object.keys(SHAPES), SHAPE_RATE = 0.5;
/* The shape a portal's world has, if any: rolled from numbers of the portal's own, so its other rolls are as they were. */
/* Great worlds (4.4.32): the biggest worlds, fifteen tiles across and nineteen down, each with an outline of its own
   made from its seed: two or three shapes (a round, a diamond or a block) set apart from each other and joined by
   causeways one room wide. The outline is worked out in rooms, so every room is joined to the rest: a tile between two
   rooms of the outline belongs to it, and so does a corner with all four rooms round it. A great world goes by a wild
   world's counts, and its view follows the Glimmerkin across as well as down. */
const GREAT = { W: 15, H: 19, label: 'Great', need: 5, like: 'wild' }, GREAT_RATE = 0.15;
function greatShape(seed) {
  const r = RNG((seed ^ 0x67ea7) >>> 0), nx = (GREAT.W + 1) / 2, ny = (GREAT.H + 1) / 2;
  const blob = (ci, cj) => { const t = r.pick(['round', 'round', 'diamond', 'block']), a = r.pick([2, 2, 2.5]), b = r.pick([1.5, 2, 2]);
    return t === 'round' ? (i, j) => (i - ci) * (i - ci) + (j - cj) * (j - cj) <= a * a + 0.5 : t === 'diamond' ? (i, j) => Math.abs(i - ci) + Math.abs(j - cj) <= a + 0.5 : (i, j) => Math.abs(i - ci) <= a && Math.abs(j - cj) <= b; };
  for (let tries = 0; tries < 40; tries++) {
    // the shapes: one low, one high, and often a third in the middle, each off to one side or the other
    const mids = [[r.int(1, nx - 2), ny - 2 - r.int(0, 1)], [r.int(1, nx - 2), 1 + r.int(0, 1)]]; if (r.chance(0.7)) mids.splice(1, 0, [r.pick([1, 2, nx - 3, nx - 2]), Math.floor(ny / 2) + r.int(-1, 0)]);
    const blobs = mids.map(([ci, cj]) => blob(ci, cj)), rooms = new Set();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (blobs.some(f => f(i, j))) rooms.add(j * nx + i);
    // causeways: from each shape's middle to the next one's, up or down first and then across
    for (let n = 0; n + 1 < mids.length; n++) { let [i, j] = mids[n]; const [ti, tj] = mids[n + 1], first = r.chance(0.5); rooms.add(j * nx + i);
      for (let leg = 0; leg < 2; leg++) { if ((leg === 0) === first) while (j !== tj) { j += Math.sign(tj - j); rooms.add(j * nx + i); } else while (i !== ti) { i += Math.sign(ti - i); rooms.add(j * nx + i); } } }
    if (rooms.size < 42 || rooms.size > 58) continue;
    const room = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && rooms.has(j * nx + i);
    const inside = (x, y) => x % 2 === 0 && y % 2 === 0 ? room(x / 2, y / 2) : x % 2 && y % 2 ? room((x - 1) / 2, (y - 1) / 2) && room((x + 1) / 2, (y - 1) / 2) && room((x - 1) / 2, (y + 1) / 2) && room((x + 1) / 2, (y + 1) / 2) : x % 2 ? room((x - 1) / 2, y / 2) && room((x + 1) / 2, y / 2) : room(x / 2, (y - 1) / 2) && room(x / 2, (y + 1) / 2);
    return Object.assign({ in: inside, rooms: rooms.size, parts: mids.length }, GREAT);
  }
  return Object.assign({ in: () => true, rooms: nx * ny, parts: 1 }, GREAT);
}
const rollGreat = (seed, rate) => RNG((seed ^ 0x9ea7b1) >>> 0).chance(rate === undefined ? GREAT_RATE : rate);
function rollShape(seed, rate) { const r = RNG((seed ^ 0x5ba9e5) >>> 0); return r.chance(rate === undefined ? SHAPE_RATE : rate) ? r.pick(SHAPE_IDS) : null; }

/* World rules: each world type has one, from the second quest on. */
const RULES = {
  emberfall: { name: 'Wildfire', short: 'Fire', text: 'Fire spreads. Burning a bramble wall sets alight every bramble and dry thicket touching it, even at the corners. A burnt thicket leaves open ground, a new way through, and any gloom beside the blaze runs from it.', intro: 'Emberfall burns. Fire spreads from bramble to bramble and through dry thickets.' },
  mossroot: { name: 'Slick moss', short: 'Moss', text: 'Dewy moss is slippery. Step onto it and you slide until something stops you, picking up anything on the way. You cannot stop halfway across, so think about where you will end up. Littles slide too.', intro: 'Mossroot has slick moss. Step on it and you slide until something stops you.' },
  cloudspire: { name: 'Gusts', short: 'Gusts', text: 'Wind pads come in pairs of the same colour. Step on one and a gust carries you, and any little, to its twin, over walls and gaps. Some ways to the portal can only be crossed by gust.', intro: 'Cloudspire has gusts. Wind pads carry you to their twin.' },
  stonesong: { name: 'Song stones', short: 'Song', text: 'A song door bars the way. Step on its song stones in order, from one dot to three, and it opens for good. Stepping on the wrong stone starts the song again, so pick your route with care.', intro: 'Stonesong has a song door. Step on its stones in order to open it.' },
  gloamglass: { name: 'Darkness', short: 'Dark', text: 'It is dark. Your Glimmerkin lights the tiles around it, and every Glow little in the party lights one tile further. Crystal lamps catch the light as you pass and stay lit.', intro: 'Gloamglass is dark. Only the tiles near you are lit.' },
  tidehollow: { name: 'Tides', short: 'Tide', text: 'The tide comes in and goes out. Sandy flats can be crossed only while it is out. A Tide little can freeze a flat to cross it at any time.', intro: 'Tidehollow has tides. Sandy flats flood while the tide is in.' }
};
const TIDE_OUT = 10, TIDE_IN = 7;   // seconds the tide stays out, then in

function makeName(r) {
  const a = ['Pip', 'Mo', 'Lu', 'Zu', 'Ki', 'No', 'Bri', 'Fen', 'Ta', 'Wob', 'Nim', 'Ol', 'Dab', 'Tiz', 'Um', 'Puk', 'Ro', 'Vee', 'Yum', 'Sno', 'Qui', 'Bo', 'Em', 'Fi'];
  const b = ['bo', 'mi', 'lu', 'zu', 'ki', 'no', 'ble', 'fen', 'ta', 'wick', 'nim', 'lo', 'dab', 'tiz', 'puk', 'ro', 'vee', 'kin', 'pet', 'sy', 'dle', 'ra', 'bit', 'moss'];
  return r.pick(a) + r.pick(b);
}
function worldName(r, biome) { return 'The ' + r.pick(ADJ) + ' ' + r.pick(biome.nouns); }

function littleLevel(xp) { let L = 1; while (xp >= 3 * L * (L + 1)) L++; return L; }      // 6, 18, 36, 60…
function kindsOf(l) { return l.kind2 ? [l.kind, l.kind2] : [l.kind]; }
function maxSparks(l) { const L = littleLevel(l.xp || 0); return 3 + (kindsOf(l).includes('stone') ? 1 : 0) + (L >= 3 ? 1 : 0) + (L >= 6 ? 1 : 0); }
function petLevel(xp) { let L = 1; while (xp >= 7.5 * L * (L + 1) + 5 * L) L++; return L; } // 20, 55, 105, 170…
function petNeed(L) { return 7.5 * L * (L + 1) + 5 * L; }
function stageOf(L) { return L >= 10 ? 3 : L >= 6 ? 2 : L >= 3 ? 1 : 0; }
const STAGES = ['Hatchling', 'Fledgling', 'Wanderer', 'Mythic'];
/* Mythic forms: which one a Glimmerkin becomes depends on what it ate and where it travelled. */
const FORMS = {
  ember: { name: 'Sunflare', text: 'a mane of living flame' },
  tide: { name: 'Tidecaller', text: 'fins and a cresting wave' },
  stone: { name: 'Cairnheart', text: 'stone horns and crystal plates' },
  bloom: { name: 'Wildcrown', text: 'a crown of flowers and leaf wings' },
  gale: { name: 'Skydancer', text: 'great wings that keep it aloft' },
  glow: { name: 'Starlantern', text: 'orbiting lights and glowing antennae' },
  prism: { name: 'Prismheart', text: 'every colour in turn and six lights circling it' },   // the seventh: only under the six-form crest
  moon: { name: 'Moonwhisker', text: 'a silver coat and a crescent on its brow' },   // the last three of circle one, learnt only (4.2.4)
  storm: { name: 'Stormmane', text: 'a mane of storm cloud with flickers of light' },
  hearth: { name: 'Hearthkeeper', text: 'small hearts circling it' }
};
const CIRCLE_ONE = ['ember', 'tide', 'stone', 'bloom', 'gale', 'glow', 'prism', 'moon', 'storm', 'hearth'];
/* Circles after the first (4.2.6): ten forms built in code from the nest's seed and the circle's number, so every nest
   has its own and the same ones come back on every load. A form is drawn from parts, named from two word tables, and
   learnt with two things from different levers, counted since the Glimmerkin's last new form. */
const GEN_PARTS = {
  coat: ['spots', 'stripes', 'none'],
  head: ['horns', 'antlers', 'crest', 'crown', 'halo', 'antenna'],
  back: ['wings', 'plumes', 'fins', 'none'],
  aura: ['orbs', 'petals', 'snow', 'sparks', 'rings']
};
const GEN_SAY = {
  coat: { spots: 'a spotted coat', stripes: 'a striped coat', none: 'a smooth coat' },
  head: { horns: 'curling horns', antlers: 'branching antlers', crest: 'a feathered crest', crown: 'a pointed crown', halo: 'a halo', antenna: 'glowing antennae' },
  back: { wings: 'wide wings', plumes: 'trailing plumes', fins: 'back fins', none: '' },
  aura: { orbs: 'circling lights', petals: 'falling petals', snow: 'drifting snowflakes', sparks: 'rising sparks', rings: 'rings of light' }
};
const GEN_FIRST = ['Mist', 'Thorn', 'Dusk', 'Pebble', 'Bright', 'Cinder', 'Hush', 'Frost', 'Fern', 'Dew', 'Rime', 'Glim', 'Brook', 'Ash', 'Coral', 'Amber', 'Willow', 'Hollow', 'Bramble', 'Sorrel', 'Thistle', 'Lumen', 'Drift', 'Ripple'];
const GEN_SECOND = ['coil', 'wing', 'veil', 'mantle', 'song', 'fin', 'crown', 'tail', 'glow', 'whisker', 'heart', 'mane', 'plume', 'dancer', 'spire', 'shade', 'bloom', 'paw', 'drift', 'light'];
const GEN_CIRCLE = ['Mistborn', 'Emberlit', 'Starwoven', 'Thistledown', 'Dewfall', 'Hollowlight', 'Brightwater', 'Cinderveil', 'Fernhollow', 'Moonmoss', 'Rimefrost', 'Willowmere', 'Amberglow', 'Brambleway', 'Ripplewood', 'Duskmeadow'];
const GEN_AVOID = ['ass', 'butt', 'poo', 'fart', 'hell', 'damn', 'kill', 'die', 'sex', 'turd', 'piss'];   // never in a name
/* What a generated form can be learnt with: berries, visits, or quests of a kind, with the amount needed. */
const GEN_LEVERS = {
  berries: { n: [8, 12] }, visits: { n: [2, 3] }, night: { n: [3, 4], key: 'qNight', what: 'quests finished at night' },
  weather: { n: [3, 4], key: 'qWeather', what: 'quests finished in weather' }, friends: { n: [3, 5], key: 'qFriends', what: 'quests finished with friends in the party' },
  trials: { n: [1, 2], key: 'qTrials', what: 'trials won' }, games: { n: [3, 5], key: 'qGames', what: 'little games played' }
};
const FIXED_NAMES = () => CIRCLE_ONE.map(f => FORMS[f].name.toLowerCase());
function genCircle(seed, n, taken) {
  const r = RNG(((seed >>> 0) ^ Math.imul(n + 7, 0x9E3779B1)) >>> 0), forms = [], names = taken || new Set(FIXED_NAMES()), looks = [], hows = new Set();
  let cname, k = r.int(0, GEN_CIRCLE.length - 1);
  for (let i = 0; i < GEN_CIRCLE.length; i++) { cname = GEN_CIRCLE[(k + i) % GEN_CIRCLE.length]; if (!names.has('circle:' + cname)) break; }
  if (names.has('circle:' + cname)) cname = GEN_CIRCLE[k] + ' ' + n;   // after sixteen circles, a number
  names.add('circle:' + cname);
  const levers = Object.keys(GEN_LEVERS);
  for (let i = 0; i < 10; i++) {
    let look, name, how, tries = 0;
    do {   // a look that differs from every other in the circle in at least two parts
      look = { coat: r.pick(GEN_PARTS.coat), head: r.pick(GEN_PARTS.head), back: r.pick(GEN_PARTS.back), aura: r.pick(GEN_PARTS.aura), h1: r.int(0, 359), h2: r.int(0, 359) };
      tries++;
    } while (looks.some(o => ['coat', 'head', 'back', 'aura'].filter(k => o[k] === look[k]).length > 2) && tries < 200);
    tries = 0;
    do { name = r.pick(GEN_FIRST) + r.pick(GEN_SECOND); tries++; } while ((names.has(name.toLowerCase()) || GEN_AVOID.some(w => name.toLowerCase().includes(w))) && tries < 200);
    tries = 0;
    do {   // two different levers, and a pair no other form in the circle uses
      const [a, b] = r.shuffle(levers.slice()).slice(0, 2).sort();
      how = [a, b].map(k => { const L = GEN_LEVERS[k], need = { k, n: r.int(L.n[0], L.n[1]) }; if (k === 'berries' || k === 'visits') need.el = r.pick(ELS); return need; });
      tries++;
    } while (hows.has(how.map(h => h.k + (h.el || '')).join('+')) && tries < 200);
    looks.push(look); names.add(name.toLowerCase()); hows.add(how.map(h => h.k + (h.el || '')).join('+'));
    const say = [GEN_SAY.head[look.head], GEN_SAY.back[look.back], GEN_SAY.aura[look.aura]].filter(Boolean);
    forms.push({ id: 'g' + n + '.' + i, name, text: say.slice(0, -1).join(', ') + ' and ' + say[say.length - 1], look, how });
  }
  return { n, name: cname, forms };
}
/* Circles two to upto, in order, so that no name comes twice in a nest. */
function genCircles(seed, upto) {
  const taken = new Set(FIXED_NAMES()), out = [];
  for (let n = 2; n <= upto; n++) out.push(genCircle(seed, n, taken));
  return out;
}
/* The Prismheart (4.4.8.2): every kind of berry eaten, the least-eaten at least three quarters as often as the most,
   and every world type visited. */
const PRISM_MIN = 4, PRISM_SHARE = 0.75;
function prismBalance(pet, visits) {
  const ate = ELS.map(el => (pet.ate || {})[el] || 0), lo = Math.min(...ate), hi = Math.max(...ate), seen = BIOMES.filter(b => ((visits || {})[b.id] || 0) > 0).length;
  return { lo, hi, seen, ok: lo >= PRISM_MIN && lo >= hi * PRISM_SHARE && seen >= BIOMES.length };
}
/* The pull towards each form: every berry of that element eaten counts 1, recent meals 3 more each, and every
   visit to that element's world type 2. Ties go to the element the creature's seed favours. */
function formScores(pet, visits) {
  const out = {}; for (const el of ELS) out[el] = ((pet.ate || {})[el] || 0) + 3 * ((pet.diet || {})[el] || 0) + 2 * ((visits || {})[(BIOMES.find(b => b.el === el) || {}).id] || 0);
  return out;
}
function formFor(pet, visits) {
  const sc = formScores(pet, visits), lean = ELS[(pet.seed >>> 0) % ELS.length];
  return ELS.slice().sort((a, b) => (sc[b] - sc[a]) || ((b === lean) - (a === lean)))[0];
}

/* ---------- pathing ---------- */
function passable(w, x, y, st) {
  if (x < 0 || y < 0 || x >= w.W || y >= w.H) return false;
  const c = w.cells[y * w.W + x];
  if (c.bog && st && st.bogSeen && !st.bogSeen[y * w.W + x]) return false;   // a swamp tile nobody has tested yet (4.4.31), in play only
  if (c.t === 'floor') return !c.enemy && !(c.flat && st && st.tide && !c.frozen);
  if (c.t === 'bridge') return !!(st && st.bridgeOpen);
  if (c.t === 'ob') return !!c.cleared;
  if (c.t === 'gate') return !!(st && st.gateOpen);
  if (c.t === 'door') return !!(st && st.songOpen);
  return false;
}
/* Where a step onto (x,y), heading (dx,dy), ends: a wind pad carries you on to its twin, and slick moss slides
   you on until the next tile would stop you or you reach ground that is not slick. */
function landing(w, x, y, dx, dy, st) {
  let c = w.cells[y * w.W + x]; if (c.pad !== undefined) return c.pad;
  while (c.slick && passable(w, x + dx, y + dy, st)) { x += dx; y += dy; c = w.cells[y * w.W + x]; }
  return y * w.W + x;
}
/* Slides make some moves one-way. A slick world is kept only if, from anywhere the plan can reach, the way back to
   the start stays open, so no slide can strand you. */
function returnsHome(w, prev, st) { const s = w.start.y * w.W + w.start.x; for (const k of prev.keys()) if (!flood(w, k % w.W, (k - k % w.W) / w.W, st).has(s)) return false; return true; }
function flood(w, sx, sy, st, avoid) {
  const prev = new Map(); const k0 = sy * w.W + sx; prev.set(k0, -1); const q = [k0];
  for (let qi = 0; qi < q.length; qi++) {
    const k = q[qi], x = k % w.W, y = (k - x) / w.W;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!passable(w, nx, ny, st)) continue;
      const nk = landing(w, nx, ny, dx, dy, st); if (prev.has(nk) || (avoid && avoid.has(nk))) continue;
      prev.set(nk, k); q.push(nk);
    }
  }
  return prev;
}
function pathFrom(prev, k) { const p = []; while (k !== -1 && k !== undefined) { p.push(k); k = prev.get(k); } return p.reverse(); }
function nearIn(w, prev, x, y) { // shortest-route region cell next to (x,y), or -1
  let best = -1, bl = 1e9;
  for (const [dx, dy] of DIRS) {
    const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue;
    const k = ny * w.W + nx; if (!prev.has(k)) continue;
    const l = pathFrom(prev, k).length; if (l < bl) { bl = l; best = k; }
  }
  return best;
}

/* Wildfire: the brambles and thickets a fire started at k burns, wave by wave (corners count as touching). */
function fireFrom(w, k) {
  const waves = [[k]], seen = new Set([k]), burns = c => (c.t === 'ob' && c.ob === 'bramble' && !c.cleared) || c.t === 'thicket';
  for (;;) {
    const next = [];
    for (const a of waves[waves.length - 1]) { const x = a % w.W, y = (a - x) / w.W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, nk = ny * w.W + nx; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w.W && ny < w.H && !seen.has(nk) && burns(w.cells[nk])) { seen.add(nk); next.push(nk); } } }
    if (!next.length) return waves; waves.push(next);
  }
}
/* Song stones: an order in which each stone can be walked to from the one before without stepping on another. */
function songOrder(w, st) {
  const ks = w.song.map(p => p.y * w.W + p.x), n = ks.length, perms = [];
  const permute = (a, rest) => { if (!rest.length) perms.push(a); rest.forEach((x, i) => permute(a.concat(x), rest.filter((_, j) => j !== i))); };
  permute([], ks.map((_, i) => i));
  for (const P of perms) {
    let ok = true;
    for (let i = 0; i + 1 < n && ok; i++) { const a = ks[P[i]], b = ks[P[i + 1]], avoid = new Set(ks.filter(k => k !== a && k !== b)); ok = flood(w, a % w.W, (a - a % w.W) / w.W, st, avoid).has(b); }
    if (ok) return P;
  }
  return null;
}
/* The intended route: clear only the critical blockers, in whatever order they come into reach. */
function planSolve(w) {
  const done = []; const st = { gateOpen: false, songOpen: false, bridgeOpen: false }; let prev, bad = null;
  for (let guard = 0; guard < 60; guard++) {
    prev = flood(w, w.start.x, w.start.y, st); let ch = false;
    if (w.plate && !st.gateOpen && prev.has(w.plate.y * w.W + w.plate.x)) { st.gateOpen = true; ch = true; }
    if (w.bridge && !st.bridgeOpen && w.planks.every(p => prev.has(p.y * w.W + p.x))) { st.bridgeOpen = true; ch = true; }   // every plank in reach mends the bridge
    if (w.slick && !bad && !returnsHome(w, prev, st)) bad = 'slide';
    if (w.song && !st.songOpen && !bad && w.song.every(p => prev.has(p.y * w.W + p.x))) { const P = songOrder(w, st); if (P) { w.song = P.map(i => w.song[i]); st.songOpen = true; ch = true; } else bad = 'song'; }
    w.cells.forEach((c, k) => {
      if (!c.crit || c._done) return;
      const x = k % w.W, y = (k - x) / w.W;
      if (nearIn(w, prev, x, y) < 0) return;
      c._done = true; done.push(c); ch = true;
      if (c.t === 'ob') c.cleared = true; else if (c.enemy) { c._e = c.enemy; c.enemy = null; }
    });
    if (!ch) break;
  }
  for (const c of done) { delete c._done; if (c.t === 'ob') c.cleared = false; if (c._e) { c.enemy = c._e; delete c._e; } }
  if (bad) prev.bad = bad;
  return prev;
}

/* A lock holds when the portal cannot be reached past it: everything else on the map cleared, opened or burnt away. */
function lockHolds(w, lk) {
  const keep = w.cells.map(c => [c.t, c.cleared, c.enemy]);
  w.cells.forEach((c, k) => { if (k === lk) return; if (c.t === 'ob') c.cleared = true; else if (c.t === 'thicket') c.t = 'floor'; c.enemy = null; });
  const reach = flood(w, w.start.x, w.start.y, { gateOpen: true, songOpen: true, bridgeOpen: true }).has(w.exit.y * w.W + w.exit.x);
  w.cells.forEach((c, k) => { [c.t, c.cleared, c.enemy] = keep[k]; });
  return !reach;
}

/* Journey errands (4.4.2). A quest that counts towards the journey asks for something other than star shards: a lost
   little to find, berries of one kind to gather, sleeping flowers to wake, or a keepsake to carry somewhere. An errand
   is set where the star shards would go, so a world with one is exactly as finishable as a world without. `n` gives
   how many steps wake the way out, from the star shards the world would need. */
const ERRANDS = { lost: { n: () => 1 }, gather: { n: need => need }, bloom: { n: need => need }, carry: { n: () => 2 } };
const ERRAND_IDS = Object.keys(ERRANDS);

/* ---------- world generator ---------- */
function genWorld(seed, party, q, sizeKey, biomeId, opts) {
  opts = opts || {};
  for (let a = 0; a < 80; a++) {
    const w = tryGen((seed + a * 7919) >>> 0, party, q, sizeKey, biomeId, opts);
    if (w) return w;
  }
  return tryGen(seed >>> 0, party, 0, 'vale', biomeId, { plain: true, eggOk: opts.eggOk, rare: opts.rare, gifts: opts.gifts, can: opts.can, fly: opts.fly, errand: opts.errand }) || tryGen(1, party, 0, 'vale', biomeId, { plain: true, errand: opts.errand }) || tryGen(1, party, 0, 'vale', biomeId, { plain: true });
}
function tryGen(seed, party, q, sizeKey, biomeId, opts) {
  const SH = opts.shape === 'great' ? greatShape(seed) : opts.shape && SHAPES[opts.shape] ? SHAPES[opts.shape] : null, sk = SH ? SH.like : sizeKey;   // a shaped world (4.4.30) has its own outline
  const r = RNG(seed), S = SH || SIZES[sizeKey], W = S.W, H = S.H;
  const inS = SH ? (x, y) => x >= 0 && y >= 0 && x < W && y < H && SH.in(x, y) : () => true;
  const biome = BIOMES.find(b => b.id === biomeId) || BIOMES[0];
  const cells = []; for (let i = 0; i < W * H; i++) cells.push({ t: 'wall' });
  if (SH) cells.forEach((c, k) => { if (!inS(k % W, (k - k % W) / W)) c.out = true; });   // open air: a wall nothing is ever set in, and nothing is drawn on
  const at = (x, y) => cells[y * W + x];
  const nx = (W + 1) / 2, ny = (H + 1) / 2, nid = (i, j) => j * nx + i;
  // growing-tree maze over the even-coordinate lattice
  const start = { i: r.int(0, nx - 1), j: ny - 1 };
  if (SH) { let row = []; for (let j = ny - 1; j >= 0 && !row.length; j--) { for (let i = 0; i < nx; i++) if (inS(i * 2, j * 2)) row.push(i); if (row.length) start.j = j; } start.i = row[start.i % row.length]; }   // the lowest row the shape has
  const parent = new Map(), depth = new Map(), deg = new Map(), carved = new Set();
  parent.set(nid(start.i, start.j), null); depth.set(nid(start.i, start.j), 0);
  at(start.i * 2, start.j * 2).t = 'floor';
  const live = [start];
  while (live.length) {
    const idx = r.chance(0.6) ? live.length - 1 : r.int(0, live.length - 1), cur = live[idx];
    const o = r.shuffle(DIRS.slice()).filter(([dx, dy]) => { const i = cur.i + dx, j = cur.j + dy; return i >= 0 && j >= 0 && i < nx && j < ny && !parent.has(nid(i, j)) && inS(i * 2, j * 2) && inS(cur.i * 2 + dx, cur.j * 2 + dy); });
    if (!o.length) { live.splice(idx, 1); continue; }
    const [dx, dy] = o[0], n = { i: cur.i + dx, j: cur.j + dy };
    parent.set(nid(n.i, n.j), cur); depth.set(nid(n.i, n.j), depth.get(nid(cur.i, cur.j)) + 1);
    deg.set(nid(n.i, n.j), (deg.get(nid(n.i, n.j)) || 0) + 1); deg.set(nid(cur.i, cur.j), (deg.get(nid(cur.i, cur.j)) || 0) + 1);
    at(n.i * 2, n.j * 2).t = 'floor'; at(cur.i * 2 + dx, cur.j * 2 + dy).t = 'floor';
    carved.add((cur.i * 2 + dx) + ',' + (cur.j * 2 + dy)); live.push(n);
  }
  const has = (i, j) => parent.has(nid(i, j));   // a room of this world: in a shaped world, not every lattice point is one
  // exit: deep and high
  let exit = null, best = -1;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!has(i, j)) continue; const s = depth.get(nid(i, j)) + (ny - 1 - j) * 0.75 + r.f() * 0.5; if (s > best && (i !== start.i || j !== start.j)) { best = s; exit = { i, j }; } }
  const path = []; for (let n = exit; n; n = parent.get(nid(n.i, n.j))) path.push(n); path.reverse();
  if (path.length < 4) return null;
  const pathKeys = new Set(path.map(n => nid(n.i, n.j)));
  const pe = []; for (let k = 0; k < path.length - 1; k++) pe.push({ x: path[k].i + path[k + 1].i, y: path[k].j + path[k + 1].j });
  const peKeys = new Set(pe.map(e => e.x + ',' + e.y));

  // critical blockers along the path
  const bossIdx = opts.rare ? pe.length - 1 : -1;
  let cand = r.shuffle(pe.map((_, k) => k).filter(k => k >= 1 && k !== bossIdx));
  // a locked world's locks are on the way to the portal: a wide chasm right in front of it, the others anywhere on the way
  const lockAt = [];
  if (opts.locks && opts.locks.length) for (const t of opts.locks.slice().sort((a, b) => (b === 'seed') - (a === 'seed'))) {
    const last = pe.length - 1, k = t === 'seed' && cand.includes(last) ? last : cand[0]; if (k === undefined) return null;
    lockAt.push([t, k]); cand = cand.filter(j => j !== k);
  }
  let moonIdx = -1, foeIdx = -1, doorIdx = -1;
  if (!opts.plain && q >= 1 && cand.length >= 3 && r.chance(0.6)) { const m = cand.filter(k => k >= 2); if (m.length) { moonIdx = m[0]; cand = cand.filter(k => k !== moonIdx); } }
  const ruleId = !opts.plain && !opts.noRule && (q >= 1 || opts.rare) && RULES[biome.id] ? biome.id : null;
  if (ruleId === 'stonesong' && cand.length >= 2) { doorIdx = Math.max(...cand); cand = cand.filter(k => k !== doorIdx); }
  if (ruleId === 'stonesong' && doorIdx < 0 && lockAt.length) return null;   // the locks left no room for the song door
  const D = DEEP[clamp(opts.deep || 0, 0, DEEP.length - 1)];
  const budget = {}; for (const p of party) budget[p.kind] = (budget[p.kind] || 0) + p.max - 1;
  // a pair blocker is paid one spark each by two littles of different main kinds, or two sparks by a twin with
  // both kinds when no other little shares its main kind (so those sparks are surely its own)
  const payPair = (A, B, dry) => {
    if (budget[A] >= 1 && budget[B] >= 1) { if (!dry) { budget[A]--; budget[B]--; } return 'two'; }
    for (const t of party) if (t.kind2 && [A, B].every(k => k === t.kind || k === t.kind2) && party.filter(p => p.kind === t.kind).length === 1 && budget[t.kind] >= 2) { if (!dry) budget[t.kind] -= 2; return 'twin'; }
    return null;
  };
  const takeKind = (need, ok) => { const ks = r.shuffle(Object.keys(budget).filter(k => !ok || ok(k))).sort((a, b) => budget[b] - budget[a]); if (!ks.length || budget[ks[0]] < need) return null; budget[ks[0]] -= need; return ks[0]; };
  // a boss is worn down one spark at a time, by anyone it does not scare. Which gloom it is comes from numbers of its
  // own, and never one that scares the whole party; its hearts are paid only by the littles brave enough to strike
  let hearts = 0, bossG = -1;
  if (opts.rare) {
    const rb = RNG((seed ^ 0xb0551e) >>> 0), mains = Object.keys(budget), fit = GLOOMS.map((_, i) => i).filter(i => mains.some(k => k !== GLOOMS[i].scares));
    bossG = rb.pick(fit); const brave = k => k !== GLOOMS[bossG].scares;
    const total = mains.filter(brave).reduce((a, k) => a + budget[k], 0), want = clamp(total - 1, 2, D.hearts); while (hearts < want && takeKind(1, brave)) hearts++; if (hearts < 1) return null;
  }
  let foeKind = null;
  if (!opts.plain && !opts.rare && q >= 2 && cand.length >= 3 && r.chance(D.foe)) { foeKind = takeKind(2); if (foeKind) foeIdx = cand.pop(); }
  let pairOb = null, pairIdx = -1;
  if (!opts.plain && !opts.noPair && q >= 1 && cand.length >= 2 && r.chance(0.55)) {
    const ok = r.shuffle(PAIR_OBS.slice()).sort((a, b) => PAIRS[b].home.includes(biome.id) - PAIRS[a].home.includes(biome.id)).filter(o => payPair(...PAIRS[o].pair, true));
    if (ok.length) { pairOb = ok[0]; payPair(...PAIRS[pairOb].pair); pairIdx = cand.shift(); }
  }
  const target = clamp(2 + Math.floor(q / 3), 2, D.gates) - (pairOb ? 1 : 0);
  const world = { seed, W, H, cells, start: { x: start.i * 2, y: start.j * 2 }, exit: { x: exit.i * 2, y: exit.j * 2 }, need: S.need, plate: null, gate: null, biome: biome.id, name: worldName(r, biome), size: sk };
  if (SH) world.shape = opts.shape;
  let gates = 0;
  if (pairIdx >= 0) { const c = at(pe[pairIdx].x, pe[pairIdx].y); c.t = 'ob'; c.ob = pairOb; c.crit = true; gates++; }
  for (const k of cand) { if (gates >= target) break; const kind = takeKind(1); if (!kind) break; const c = at(pe[k].x, pe[k].y); c.t = 'ob'; c.ob = KINDS[kind].clears; c.crit = true; gates++; }
  if (gates < 1 && !opts.rare) return null;
  if (bossIdx >= 0) { const c = at(pe[bossIdx].x, pe[bossIdx].y); c.enemy = { g: bossG, tough: hearts, boss: true }; c.crit = true; }
  if (foeIdx >= 0) {
    // the little budgeted to chase it off must not be scared of it: every kind is scared of one gloom only, so the next will do
    const c = at(pe[foeIdx].x, pe[foeIdx].y); const wk = r.pick(party).kind; let gi = r.chance(0.55) ? GLOOMS.findIndex(g => g.weak === wk) : r.int(0, GLOOMS.length - 1);
    if (GLOOMS[gi].scares === foeKind) gi = (gi + 1) % GLOOMS.length;
    c.enemy = { g: gi, tough: 2 }; c.crit = true; c.planKind = foeKind;
  }

  for (const [t, k] of lockAt) {
    const c = at(pe[k].x, pe[k].y); c.crit = true; c.lock = t;
    if (t === 'bell') c.enemy = { g: r.int(0, GLOOMS.length - 1), tough: 4, giant: true }; else { c.t = 'ob'; c.ob = LOCKS[t]; }
  }
  if (lockAt.length) world.locks = lockAt.map(([t]) => t);

  // moon gate + plate
  const protect = new Set();
  if (moonIdx >= 0) {
    const beyond = path[moonIdx + 1], bKey = nid(beyond.i, beyond.j);
    const before = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if ((i === start.i && j === start.j) || !has(i, j)) continue;
      let ok = true; for (let n = { i, j }; n; n = parent.get(nid(n.i, n.j))) if (nid(n.i, n.j) === bKey) { ok = false; break; }
      if (ok) before.push({ i, j });
    }
    const off = before.filter(n => !pathKeys.has(nid(n.i, n.j)));
    const pool = off.length && r.chance(0.7) ? off : before;
    if (pool.length) {
      const pn = r.pick(pool);
      world.plate = { x: pn.i * 2, y: pn.j * 2 }; world.gate = { x: pe[moonIdx].x, y: pe[moonIdx].y };
      at(world.gate.x, world.gate.y).t = 'gate';
      for (let n = pn; n; n = parent.get(nid(n.i, n.j))) { const p = parent.get(nid(n.i, n.j)); if (!p) break; protect.add((n.i + p.i) + ',' + (n.j + p.j)); if (pathKeys.has(nid(p.i, p.j))) break; }
    }
  }

  // a song door on the way to the portal, with its stones somewhere before it
  if (doorIdx >= 0) {
    const bKey = nid(path[doorIdx + 1].i, path[doorIdx + 1].j), before = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if ((i === start.i && j === start.j) || !has(i, j) || (world.plate && world.plate.x === i * 2 && world.plate.y === j * 2)) continue;
      let ok = true; for (let n = { i, j }; n; n = parent.get(nid(n.i, n.j))) if (nid(n.i, n.j) === bKey) { ok = false; break; }
      if (ok) before.push({ i, j });
    }
    const want = sk === 'nook' ? 2 : 3; if (before.length < want) return null;
    const off = r.shuffle(before.filter(n => !pathKeys.has(nid(n.i, n.j)))), on = r.shuffle(before.filter(n => pathKeys.has(nid(n.i, n.j))));
    const picks = (r.chance(0.7) ? off.concat(on) : on.concat(off)).slice(0, want);
    world.song = picks.map(n => ({ x: n.i * 2, y: n.j * 2 })); world.door = { x: pe[doorIdx].x, y: pe[doorIdx].y }; at(world.door.x, world.door.y).t = 'door';
    for (const pn of picks) for (let n = pn; n; n = parent.get(nid(n.i, n.j))) { const p = parent.get(nid(n.i, n.j)); if (!p) break; protect.add((n.i + p.i) + ',' + (n.j + p.j)); if (pathKeys.has(nid(p.i, p.j))) break; }
  }

  // gusts: one step of the route becomes a wall, and a pair of wind pads carries you over it
  const nodeOk = n => has(n.i, n.j) && !(n.i === start.i && n.j === start.j) && !(n.i === exit.i && n.j === exit.j) && !(world.plate && world.plate.x === n.i * 2 && world.plate.y === n.j * 2) && !(world.song && world.song.some(p => p.x === n.i * 2 && p.y === n.j * 2));
  if (ruleId === 'cloudspire') {
    const free = r.shuffle(pe.map((e, k) => k).filter(k => k >= 1 && k !== bossIdx && at(pe[k].x, pe[k].y).t === 'floor' && !at(pe[k].x, pe[k].y).enemy));
    const pads = [], near = n => pads.some(p => Math.abs(p.i - n.i) + Math.abs(p.j - n.j) <= 1);
    const pair = (A, B) => { const a = at(A.i * 2, A.j * 2), b = at(B.i * 2, B.j * 2); a.pad = B.j * 2 * W + B.i * 2; b.pad = A.j * 2 * W + A.i * 2; a.padHue = b.padHue = pads.length / 2; pads.push(A, B); };
    if (free.length) {
      const cut = free[0], bKey = nid(path[cut + 1].i, path[cut + 1].j), side = [[], []];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let after = false; for (let n = { i, j }; n; n = parent.get(nid(n.i, n.j))) if (nid(n.i, n.j) === bKey) { after = true; break; } if (nodeOk({ i, j })) side[after ? 1 : 0].push({ i, j }); }
      if (!side[0].length || !side[1].length) return null;
      at(pe[cut].x, pe[cut].y).t = 'wall'; world.cut = { x: pe[cut].x, y: pe[cut].y };
      const A = r.pick(side[0]), B = r.pick(side[1].filter(n => Math.abs(n.i - A.i) + Math.abs(n.j - A.j) > 1).concat(side[1]).slice(0, side[1].length)); pair(A, B);
    }
    if (sk !== 'nook') { const all = r.shuffle([]); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (nodeOk({ i, j }) && !near({ i, j })) all.push({ i, j }); r.shuffle(all); const A = all[0], B = A && all.find(n => !near(n) && Math.abs(n.i - A.i) + Math.abs(n.j - A.j) > 2); if (A && B) pair(A, B); }
    world.pads = pads.length / 2; if (!world.pads) return null;
  }

  // optional blockers on side branches
  const pOpt = opts.plain ? 0 : q === 0 ? 0.25 : 0.42;
  const pk = party.map(p => p.kind);
  for (const key of carved) {
    if (peKeys.has(key) || protect.has(key) || !r.chance(pOpt)) continue;
    const [x, y] = key.split(',').map(Number), c = at(x, y);
    if (r.chance(0.3)) c.enemy = { g: r.int(0, GLOOMS.length - 1), tough: q < 2 ? 2 : r.int(2, 3) };
    else if (!opts.plain && !opts.noPair && q >= 1 && r.chance(0.14)) { c.t = 'ob'; c.ob = r.pick(PAIR_OBS); }
    else { c.t = 'ob'; c.ob = ruleId === 'emberfall' && r.chance(0.5) ? 'bramble' : r.chance(0.65) ? KINDS[r.pick(pk)].clears : r.pick(OB_TYPES); }
  }
  // shortcuts through uncarved edges
  if (!opts.plain) {
    const unc = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (i + 1 < nx && !carved.has((i * 2 + 1) + ',' + (j * 2)) && has(i, j) && has(i + 1, j) && inS(i * 2 + 1, j * 2)) unc.push([i * 2 + 1, j * 2]);
      if (j + 1 < ny && !carved.has((i * 2) + ',' + (j * 2 + 1)) && has(i, j) && has(i, j + 1) && inS(i * 2, j * 2 + 1)) unc.push([i * 2, j * 2 + 1]);
    }
    r.shuffle(unc); const n = Math.min(unc.length, r.int(1, sk === 'nook' ? 2 : 3));
    for (let k = 0; k < n; k++) { const c = at(unc[k][0], unc[k][1]); c.t = 'ob'; c.ob = ruleId === 'emberfall' && r.chance(0.5) ? 'bramble' : r.pick(OB_TYPES); }
  }
  // islets on pillar cells
  const islets = [];
  if (!opts.plain) {
    const pil = []; for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) if (inS(x, y)) pil.push([x, y]);
    r.shuffle(pil); const n = r.int(1, 2);
    for (let k = 0; k < n && k < pil.length; k++) { const c = at(pil[k][0], pil[k][1]); c.t = 'islet'; islets.push(c); }
  }

  // the world type's own rule
  world.rule = ruleId;
  const spot = k => !(at(k % W, (k - k % W) / W).t !== 'floor' || k === world.start.y * W + world.start.x || k === world.exit.y * W + world.exit.x || (world.plate && k === world.plate.y * W + world.plate.x));
  if (world.rule === 'tidehollow') {
    // sandy flats, some of them on the way to the portal: crossable only while the tide is out
    const onPath = r.shuffle(pe.map(e => e.y * W + e.x).concat(path.map(n => n.j * 2 * W + n.i * 2)).filter(spot));
    const off = r.shuffle(cells.map((_, k) => k).filter(k => spot(k) && !onPath.includes(k)));
    const want = { nook: 3, vale: 4, realm: 5, wild: 7 }[sk], picks = onPath.slice(0, Math.min(2, onPath.length)).concat(off).slice(0, want);
    for (const k of picks) cells[k].flat = true;
    world.flats = picks.length;
  } else if (world.rule === 'gloamglass') {
    // crystal lamps, mostly in dead ends and side passages, that stay lit once passed
    const ends = r.shuffle(cells.map((_, k) => k).filter(k => spot(k) && (k % W) % 2 === 0 && ((k - k % W) / W) % 2 === 0)).sort((a, b) => ((deg.get(nid((a % W) / 2, (a - a % W) / W / 2)) || 0) - (deg.get(nid((b % W) / 2, (b - b % W) / W / 2)) || 0)));
    const n = { nook: 2, vale: 3, realm: 3, wild: 5 }[sk]; for (const k of ends.slice(0, n)) cells[k].lamp = true;
    world.lamps = Math.min(n, ends.length);
  }

  if (world.rule === 'emberfall') {
    // dry thickets on the pillars between paths: walls that burn away to open ground when fire reaches them
    let n = 0; for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) { const c = at(x, y); if (c.t === 'wall' && !c.out && r.chance(0.6)) { c.t = 'thicket'; n++; } }
    world.thickets = n;
  }
  if (world.rule === 'mossroot') {
    // slick moss on open floor, never beside anything that can change (a blocker, a gate, a door or a gloom), so a
    // slide always ends in the same place whatever has been cleared
    const live = c => c.t === 'ob' || c.t === 'gate' || c.t === 'door' || !!c.enemy;
    const calm = k => { const x = k % W, y = (k - x) / W; return DIRS.every(([dx, dy]) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= W || b >= H || !live(at(a, b)); }); };
    let n = 0; for (let k = 0; k < cells.length; k++) if (spot(k) && !cells[k].enemy && calm(k) && r.chance(0.5)) { cells[k].slick = true; n++; }
    if (n < 3) return null;
    world.slick = n;
    // with everything cleared and opened, no slide may strand you either
    const st = { gateOpen: true, songOpen: true }, keep = cells.map(c => [c.cleared, c.enemy]); cells.forEach(c => { if (c.t === 'ob') c.cleared = true; c.enemy = null; });
    const all = flood(world, world.start.x, world.start.y, st), ok = returnsHome(world, all, st);
    cells.forEach((c, k) => { if (c.t === 'ob') c.cleared = keep[k][0]; c.enemy = keep[k][1]; });
    if (!ok) return null;
  }

  // each lock is the only way through: with every other blocker gone, every gate and door open and every thicket burnt,
  // the portal is still out of reach while that one lock stands. Otherwise this layout is dropped for another
  if (lockAt.length && !lockAt.every(([, k]) => lockHolds(world, pe[k].y * W + pe[k].x))) return null;

  // loot
  const region = planSolve(world);
  if (region.bad || !region.has(world.exit.y * W + world.exit.x)) return null;
  const nodes = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * 2, y = j * 2; if (!has(i, j)) continue;
    if ((x === world.start.x && y === world.start.y) || (x === world.exit.x && y === world.exit.y)) continue;
    if (world.plate && world.plate.x === x && world.plate.y === y) continue;
    if (at(x, y).lamp || at(x, y).pad !== undefined || (world.song && world.song.some(p => p.x === x && p.y === y))) continue;
    nodes.push({ x, y, c: at(x, y), inPlan: region.has(y * W + x), dead: (deg.get(nid(i, j)) || 0) <= 1, d: depth.get(nid(i, j)) });
  }
  const inPlan = r.shuffle(nodes.filter(n => n.inPlan)).sort((a, b) => (b.dead - a.dead) || (b.d - a.d));
  // a journey errand takes the star shards' places, so it is exactly as reachable as they are
  const E = opts.errand && ERRANDS[opts.errand.id] ? opts.errand : null, goal = E ? ERRANDS[E.id].n(world.need) : world.need;
  if (inPlan.length < Math.max(world.need, goal)) return null;
  const used = [];
  if (!E) for (let k = 0; k < world.need; k++) { inPlan[k].c.item = { k: 'shard' }; used.push(inPlan[k]); }
  else if (E.id === 'carry') {
    // the keepsake waits in the deepest place, and the place it goes to is the furthest from it the plan reaches
    const a = inPlan[0], b = inPlan.slice(1).sort((m, n) => (Math.abs(n.x - a.x) + Math.abs(n.y - a.y)) - (Math.abs(m.x - a.x) + Math.abs(m.y - a.y)))[0];
    a.c.item = { k: 'shard', look: 'carry', thing: E.thing, keep: true }; b.c.drop = true; world.drop = { x: b.x, y: b.y }; used.push(a, b);
  } else for (let k = 0; k < goal; k++) { inPlan[k].c.item = { k: 'shard', look: E.id, el: E.el, seed: E.seed, keep: true }; used.push(inPlan[k]); }
  if (E) { world.need = goal; world.errand = Object.assign({}, E); }
  const rest = r.shuffle(inPlan.filter(n => !used.includes(n)));
  const berry = n => ({ k: 'berry', el: r.chance(0.6) ? biome.el : r.pick(ELS), n: n || 1 });
  // Fewer eggs and tools: only some ordinary worlds may hold an egg, and a chest seldom holds a tool the player
  // already has plenty of. Both are rolled from numbers of their own, so the rest of the world is as it was.
  const rf = RNG((seed ^ 0x2c1b3c6d) >>> 0), held = opts.held || {};
  let eggs = opts.eggOk && !opts.rare && q > 0 && !rf.chance(EGG_CHANCE) ? 1 : 0;   // a world not chosen counts as already holding its egg
  const egg = tw => { eggs++; return { k: 'egg', hue: r.int(0, 359), twin: !!tw || r.chance(opts.twin || 0) }; };
  const chest = (a, b) => { const dust = r.int(a, b); let tool = r.chance(0.45) ? r.pick(['seed', 'lantern', 'key', 'bell']) : null; if (tool && (held[tool] || 0) >= TOOL_PLENTY && !rf.chance(TOOL_KEEP)) tool = null; return { k: 'chest', dust, tool }; };
  if (opts.rare && opts.eggOk && !rest.length) return null;   // a rare portal's twin egg needs a tile on the way
  if (rest.length && opts.eggOk && (q === 0 || opts.rare)) { const n = rest.shift(); n.c.item = egg(opts.rare); n.c.item.keep = true; }
  if (rest.length) rest.shift().c.item = { k: 'dew', keep: true };
  for (const n of rest) if (r.chance(0.55)) n.c.item = berry();
  for (const n of nodes) {
    if (n.inPlan || n.c.item || n.c.slick) continue;     // nothing waits where you can only slide past
    const v = r.f();
    n.c.item = v < 0.35 ? chest(10, 18) : v < 0.55 && opts.eggOk && eggs < 1 ? egg() : v < 0.7 ? { k: 'shard', bonus: true } : v < 0.8 ? { k: 'dew' } : berry(2);
  }
  for (const c of islets) { const v = r.f(); c.item = v < 0.45 ? chest(8, 14) : v < 0.55 && opts.eggOk && eggs < 1 ? egg() : berry(2); }
  for (const key of carved) { const [x, y] = key.split(',').map(Number), c = at(x, y); if (c.t === 'floor' && !c.enemy && !c.item && !c.slick && r.chance(0.12)) c.item = berry(); }
  // special finds go only where this party could actually get to
  if (opts.gifts && opts.gifts.length) {
    // everything this party could clear, cleared, every gloom gone and every gate and door open
    const can = new Set(opts.can || party.map(p => p.kind)), keep = cells.map(c => [c.cleared, c.enemy]);
    // (a gloom that scares every little in the party stays where it is)
    // (a lock is opened with the tool kept for it)
    cells.forEach(c => { if (c.t === 'ob' && (c.lock || canClear(c.ob, can))) c.cleared = true; if (c.enemy && (c.lock || !party.every(p => scared(c.enemy, p.kind)))) c.enemy = null; });
    const seen = flood(world, world.start.x, world.start.y, { gateOpen: true, songOpen: true });
    cells.forEach((c, k) => { c.cleared = keep[k][0]; c.enemy = keep[k][1]; });
    const free = n => !n.c.item || !(n.c.item.keep || (n.c.item.k === 'shard' && !n.c.item.bonus));
    const far = r.shuffle(nodes.filter(n => !n.inPlan && !n.c.slick && seen.has(n.y * W + n.x) && free(n))).map(n => n.c);
    const near = r.shuffle(nodes.filter(n => n.inPlan && free(n))).map(n => n.c);
    const spots = far.concat(opts.fly ? r.shuffle(islets.slice()) : [], near);
    world.gifts = 0; opts.gifts.forEach((id, i) => { if (spots[i]) { spots[i].item = { k: 'gift', id }; world.gifts++; } });
  }
  // a secret door to a bonus world: on a quiet tile the plan reaches, in a dead end off the route where there is one.
  // It is rolled from its own numbers, so the rest of the world is the same with or without it.
  if (opts.secret && !opts.plain && !opts.rare) {
    const rs = RNG((seed ^ 0x5ec4e7) >>> 0);
    if (rs.chance(opts.secret === true ? SECRET_RATE : opts.secret)) {
      const off = n => pathKeys.has(nid(n.x / 2, n.y / 2)) ? 0 : 1;
      const ok = rs.shuffle(nodes.filter(n => n.inPlan && !n.c.slick && !n.c.flat && !n.c.drop && (!n.c.item || n.c.item.k === 'berry'))).sort((a, b) => (b.dead - a.dead) || (off(b) - off(a)));
      if (ok.length) { ok[0].c.item = null; world.secret = { x: ok[0].x, y: ok[0].y }; }
    }
  }
  // a treasure vault: a door set in a wall beside ground the plan reaches, locked with one of the tools (from those
  // the player holds, when they hold any). It is a wall still, off the way, so the world is finished with or without
  // it, and it is rolled from numbers of its own like the secret door.
  if (opts.vault && !opts.plain && !opts.rare) {
    const rv = RNG((seed ^ 0x7a0175) >>> 0);
    if (rv.chance(opts.vault === true ? VAULT_RATE : opts.vault)) {
      const cut = world.cut ? world.cut.y * W + world.cut.x : -1, ok = [];
      for (let k = 0; k < cells.length; k++) { const x = k % W, y = (k - x) / W; if (cells[k].t === 'wall' && !cells[k].out && k !== cut && (x + y) % 2 === 1 && nearIn(world, region, x, y) >= 0) ok.push(k); }
      if (ok.length) {
        const k = rv.pick(ok), tools = opts.vaultTools && opts.vaultTools.length ? opts.vaultTools : VAULT_TOOLS;
        world.vault = { x: k % W, y: (k - k % W) / W, tool: rv.pick(tools) }; cells[k].vault = { tool: world.vault.tool };
      }
    }
  }
  // a two-step puzzle: a sunken chest or a dark cave set in a wall like a vault, opened by two things used in the right
  // order. Only puzzles the player can open are asked for (`puzzles`); it is off the way and rolled from numbers of its own
  if (opts.puzzle && !opts.plain && !opts.rare) {
    const rp = RNG((seed ^ 0x9a221e) >>> 0), ids = (opts.puzzles || PUZZLE_IDS).filter(id => PUZZLES[id]);
    if (ids.length && rp.chance(opts.puzzle === true ? PUZZLE_RATE : opts.puzzle)) {
      const cut = world.cut ? world.cut.y * W + world.cut.x : -1, ok = [];
      for (let k = 0; k < cells.length; k++) { const x = k % W, y = (k - x) / W; if (cells[k].t === 'wall' && !cells[k].out && !cells[k].vault && k !== cut && (x + y) % 2 === 1 && nearIn(world, region, x, y) >= 0) ok.push(k); }
      if (ok.length) { const k = rp.pick(ok), id = rp.pick(ids); world.puzzle = { x: k % W, y: (k - k % W) / W, id }; cells[k].puzzle = { id, step: 0 }; }
    }
  }
  // a keepsake place: a song door that asks for a tune on your chime stones, or a shrine that takes a starfruit. Only
  // those the player can use are asked for (`relics`); it is set in a wall like a vault, off the way, from numbers of its own
  if (opts.relic && !opts.plain && !opts.rare) {
    const ra = RNG((seed ^ 0x5e11c5) >>> 0), ids = (opts.relics || RELIC_IDS).filter(id => RELIC_IDS.includes(id));
    if (ids.length && ra.chance(opts.relic === true ? RELIC_RATE : opts.relic)) {
      const cut = world.cut ? world.cut.y * W + world.cut.x : -1, ok = [];
      for (let k = 0; k < cells.length; k++) { const x = k % W, y = (k - x) / W; if (cells[k].t === 'wall' && !cells[k].out && !cells[k].vault && !cells[k].puzzle && k !== cut && (x + y) % 2 === 1 && nearIn(world, region, x, y) >= 0) ok.push(k); }
      if (ok.length) { const k = ra.pick(ok), id = ra.pick(ids); world.relic = { x: k % W, y: (k - k % W) / W, id }; cells[k].relic = { id, done: false }; }
    }
  }
  // a trial: a sealed room behind a stone arch, set in a wall like a vault, off the way. Each world type has a trial
  // of its own (TRIALS); only the ones built so far are asked for (`trials`). It is rolled from numbers of its own, and
  // whatever it needs inside the world (the rune lock's carved stones) is placed after the world is proven finishable
  if (sizeKey === 'wild' && !opts.plain) {
    // a wild world's rest spot (4.4.18): bare floor the planned route reaches, well away from the start, from numbers of its own
    const rr = RNG((seed ^ 0x4e570) >>> 0), sk = world.start.y * W + world.start.x, ek = world.exit.y * W + world.exit.x;
    const bare = [...region.keys()].filter(k => { const c = cells[k], x = k % W, y = (k - x) / W; return c && c.t === 'floor' && k !== sk && k !== ek && Math.abs(x - world.start.x) + Math.abs(y - world.start.y) >= 4 && Object.keys(c).every(f => f === 't' || (!c[f] && f !== 'pad')) && !(world.song || []).some(p => p.x === x && p.y === y) && !(world.secret && world.secret.x === x && world.secret.y === y) && !(world.plate && world.plate.x === x && world.plate.y === y); });
    if (bare.length) { const k = rr.pick(bare); cells[k].rest = true; world.rest = { x: k % W, y: (k - k % W) / W }; }
  }
  if (opts.trial && !opts.plain && !opts.rare) {
    const rt = RNG((seed ^ 0x7c1a15) >>> 0), id = (opts.trials || TRIAL_IDS).find(i => TRIALS[i] && TRIALS[i].biome === biome.id);
    if (id && rt.chance(opts.trial === true ? TRIAL_RATE : opts.trial)) {
      const cut = world.cut ? world.cut.y * W + world.cut.x : -1, ok = [];
      for (let k = 0; k < cells.length; k++) { const x = k % W, y = (k - x) / W; if (cells[k].t === 'wall' && !cells[k].out && !cells[k].vault && !cells[k].puzzle && !cells[k].relic && k !== cut && (x + y) % 2 === 1 && nearIn(world, region, x, y) >= 0) ok.push(k); }
      const T = ok.length ? { id, tries: 0, done: false, sealed: false, past: [], sel: [] } : null;
      if (T && id === 'rune') {
        // three carved stones, each with one clue, on bare floor the planned route reaches
        const busy = new Set([world.start.y * W + world.start.x, world.exit.y * W + world.exit.x, ...(world.song || []).map(p => p.y * W + p.x), world.secret ? world.secret.y * W + world.secret.x : -1, world.plate ? world.plate.y * W + world.plate.x : -1]);
        const bare = [...region.keys()].filter(k => { const c = cells[k]; return c && c.t === 'floor' && !busy.has(k) && Object.keys(c).every(f => f === 't' || (!c[f] && f !== 'pad')); });
        if (bare.length >= 3) { Object.assign(T, runeLock(rt)); rt.shuffle(bare).slice(0, 3).forEach((k, i) => { cells[k].rune = i + 1; }); } else T.id = null;
      }
      if (T && id === 'mirror') Object.assign(T, mirrorBoard(rt));
      if (T && id === 'pools') Object.assign(T, poolsPuzzle(rt));
      if (T && id === 'song') Object.assign(T, stepTune(rt));
      if (T && id === 'boulder') T.seed = rt.int(1, 2e9);   // the board is made when the arch is first opened
      if (T && T.id) { const k = rt.pick(ok); world.trial = { x: k % W, y: (k - k % W) / W, id }; cells[k].trial = T; }
    }
  }
  if (opts.movers && !opts.plain && !opts.rare) moversFor(world, region, pe, RNG((seed ^ 0x3a7d2e) >>> 0), !!E);
  if (opts.twoWays && !opts.plain && !opts.rare && sk !== 'nook') quickWay(world, region, RNG((seed ^ 0x2a7e5) >>> 0), opts.twoWays === true ? TWO_WAYS_RATE : opts.twoWays);
  if (opts.weather && !opts.plain && !opts.rare) weatherFor(world, region, RNG((seed ^ 0x3e47e5) >>> 0));
  if (opts.crossings && !opts.plain && !opts.rare && !world.locks) crossingsFor(world, region, pe, RNG((seed ^ 0x6b1d9e) >>> 0), opts.crossings === true ? CROSS_RATE : opts.crossings);
  return world;
}
/* ---------- weather (section 4.4.21) ----------
   Some worlds have weather for the visit, rolled from numbers of their own after the world is proven finishable: rain,
   fog or wind. In rain, a dry hollow in a wall between two tiles the plan already reaches fills into a path a little
   while after arriving, so the route never needs it. Fog shortens how far you see; wind now and then pushes the
   Glimmerkin a step. Wind keeps out of Mossroot and Cloudspire, and fog out of Gloamglass, which have enough of both. */
const WEATHER_RATE = 0.45, WEATHERS = ['rain', 'fog', 'wind'];
function weatherFor(world, region, r) {
  if (!r.chance(WEATHER_RATE)) return;
  const ok = WEATHERS.filter(id => !(id === 'wind' && (world.rule === 'mossroot' || world.rule === 'cloudspire')) && !(id === 'fog' && world.rule === 'gloamglass'));
  const id = r.pick(ok); world.weather = id; if (id === 'wind') world.windDir = r.int(0, 3);
  if (id !== 'rain') return;
  const { W, H, cells } = world, cut = world.cut ? world.cut.y * W + world.cut.x : -1;
  const calm = (x, y) => DIRS.every(([dx, dy]) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= W || b >= H || !cells[b * W + a].slick; });
  const ok2 = [];
  for (let k = 0; k < cells.length; k++) {
    const c = cells[k], x = k % W, y = (k - x) / W; if ((x + y) % 2 !== 1 || k === cut || !calm(x, y)) continue;
    if (Object.keys(c).some(f => f !== 't' && c[f]) || c.t !== 'wall') continue;
    const [dx, dy] = x % 2 ? [1, 0] : [0, 1], a = (y - dy) * W + x - dx, b = (y + dy) * W + x + dx;
    if (x - dx < 0 || y - dy < 0 || x + dx >= W || y + dy >= H) continue;
    if (region.has(a) && region.has(b) && cells[a].t === 'floor' && cells[b].t === 'floor') ok2.push(k);
  }
  if (ok2.length) { const k = r.pick(ok2); cells[k].hollow = true; world.hollow = { x: k % W, y: (k - k % W) / W }; }
}
/* ---------- crossings (section 4.4.31): a broken bridge and a swamp ----------
   Placed last of all, after the world is proven finishable, from numbers of their own, so a world with them is the
   same world as without, tile for tile, apart from the bridge's own tile, its planks and the swamp's marks.
   A broken bridge takes one bare step of the way to the portal that is the only way on. Its planks lie on quiet tiles
   the plan reaches without crossing it, so the same sparks finish the world; planSolve mends it once every plank is
   in reach. A swamp is a patch of plain walls and bare floor that looks all the same from above: the floor is firm
   ground and the walls are deep water, which is only what they already were. Nothing about the way changes. */
const CROSS_RATE = { bridge: 0.4, swamp: 0.6 }, SWAMP_SIZES = [[5, 5], [5, 3], [3, 5]];
const bogHidden = c => !!c.bog && (c.t === 'wall' || c.t === 'floor') && Object.keys(c).every(f => f === 't' || f === 'bog' || !c[f]);   // a swamp tile that looks like every other until it is tested
function crossingsFor(world, region, pe, r, rate) {
  const { W, H, cells } = world, ek = world.exit.y * W + world.exit.x, wantB = r.chance(rate.bridge), wantS = r.chance(rate.swamp);
  const beat = new Set(cells.flatMap(c => c.enemy && c.enemy.walk ? c.enemy.walk.beat : [])), rolls = new Set((world.rollers || []).map(o => o.k));
  const quiet = k => moverBare(world, k) && !beat.has(k) && !rolls.has(k);
  const calm = (x, y) => DIRS.every(([dx, dy]) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= W || b >= H || !cells[b * W + a].slick; });
  if (wantB) {
    const hk = world.hollow ? world.hollow.y * W + world.hollow.x : -1, n = world.size === 'nook' ? 1 : world.size === 'wild' ? 3 : 2;
    for (const e of r.shuffle(pe.slice(1))) {
      const k = e.y * W + e.x, c = cells[k]; if (!quiet(k) || !region.has(k) || !calm(e.x, e.y)) continue;
      // the only way on: with this step walled up and everything else opened (the rain's hollow filled too), no portal
      c.t = 'wall'; if (hk >= 0) cells[hk].t = 'floor'; const only = lockHolds(world, k); if (hk >= 0) cells[hk].t = 'wall';
      c.t = 'bridge'; const near = only ? planSolve(world) : null;
      const spots = near && !near.has(ek) && !near.bad ? [...near.keys()].filter(j => quiet(j) && pathFrom(near, j).length > 2) : [];
      if (spots.length < n) { c.t = 'floor'; continue; }
      world.bridge = { x: e.x, y: e.y }; world.planks = r.shuffle(spots).slice(0, n).map(j => { cells[j].item = { k: 'plank', keep: true }; return { x: j % W, y: (j - j % W) / W }; });
      break;
    }
  }
  if (wantS && world.rule !== 'gloamglass' && !world.slick) {
    // a tile may be hidden if it is a plain wall or bare floor; a find, a blocker or a gloom may stand in the swamp in
    // plain sight; anything else (a gate, a plate, a pad, a hole, a portal and so on) keeps the swamp away
    const way = new Set(pathFrom(region, ek)), nothing = c => Object.keys(c).every(f => f === 't' || !c[f]);
    const fixed = new Set([world.start, world.exit, world.plate, world.secret, world.bridge, ...(world.song || [])].filter(Boolean).map(p => p.y * W + p.x));
    const shown = (c, k) => !fixed.has(k) && !beat.has(k) && !rolls.has(k) && (c.t === 'ob' || c.t === 'islet' || c.t === 'floor') && Object.keys(c).every(f => !c[f] || ['t', 'ob', 'crit', 'lock', 'item', 'enemy', 'cleared', 'planKind'].includes(f)) && !(c.enemy && (c.enemy.walk || c.enemy.boss || c.enemy.giant)) && !(c.item && (c.item.k === 'lost' || c.item.k === 'plank' || c.item.look));
    const fits = (x0, y0, w, h) => {
      let firm = 0, on = 0;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const k = y * W + x, c = cells[k]; if (c.t === 'floor' && nothing(c) && !fixed.has(k) && !beat.has(k) && !rolls.has(k)) { if (region.has(k)) firm++; if (way.has(k)) on++; } else if (!(c.t === 'wall' && nothing(c)) && !shown(c, k)) return false; }
      return firm >= 3 && on >= 1;
    };
    const all = sizes => sizes.flatMap(([w, h]) => { const o = []; for (let y = 0; y + h <= H; y++) for (let x = 0; x + w <= W; x++) if (fits(x, y, w, h)) o.push({ x, y, w, h }); return o; });
    let ok = all(SWAMP_SIZES); if (!ok.length) ok = all([[3, 3]]);
    if (ok.length) { const P = r.pick(ok); world.swamp = P; for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) cells[y * W + x].bog = true; }
  }
}
/* ---------- two ways out (section 4.4.20) ----------
   Some worlds have a second, quick portal near the start as well as the far one. Both wake with the star shards; the
   far one doubles the bright finish. The quick portal is on a quiet tile the plan reaches, at most a third of the way
   to the far one, placed after the world is proven finishable from numbers of its own, so the world is otherwise the same. */
const TWO_WAYS_RATE = 0.35, TWO_WAYS_FAR = 8;
function quickWay(world, region, r, rate) {
  if (!r.chance(rate)) return;
  const W = world.W, ek = world.exit.y * W + world.exit.x, far = pathFrom(region, ek).length - 1; if (far < TWO_WAYS_FAR) return;
  const lost = world.lost ? world.lost.y * W + world.lost.x : -1, rolls = new Set((world.rollers || []).map(o => o.k)), beat = new Set(world.cells.flatMap(c => c.enemy && c.enemy.walk ? c.enemy.walk.beat : []));
  const ok = [...region.keys()].filter(k => { const d = pathFrom(region, k).length - 1; return d >= 2 && d <= far / 3 && k !== lost && !rolls.has(k) && !beat.has(k) && moverBare(world, k); });
  if (!ok.length) return;
  const k = r.pick(ok); world.cells[k].quick = true; world.quick = { x: k % W, y: (k - k % W) / W };
}
/* ---------- things that move (section 4.4.19) ----------
   Placed after the world is proven finishable, from numbers of their own, so a world with them is the same world as
   without: a wandering gloom is one of the world's own glooms off the way that walks a short beat; a rolling boulder
   crosses one step of the way to the portal, in and out of two holes in the walls either side, and never rolls onto
   the Glimmerkin; a lost little waits on a quiet tile the plan reaches and follows once found. */
const MOVER_RATE = { wander: 0.5, roll: 0.4, lost: 0.25 }, MOVER_WILD = { wander: 0.85, roll: 0.75, lost: 0.5 };
function moverBare(world, k, items) {   // items: a tile with a loose find on it will do (a gloom can stand on it for a moment)
  const c = world.cells[k], W = world.W, busy = [world.start, world.exit, world.plate, world.secret, ...(world.song || [])].some(p => p && p.y * W + p.x === k);
  const loose = items && c && c.item && !c.item.keep && c.item.k !== 'lost' && c.item.k !== 'gift';
  return !!c && c.t === 'floor' && !busy && Object.keys(c).every(f => f === 't' || (loose && f === 'item') || (!c[f] && f !== 'pad'));
}
function moversFor(world, region, pe, r, errand) {
  const { W, H, cells } = world, rate = world.size === 'wild' ? MOVER_WILD : MOVER_RATE, out = {};
  // a wandering gloom: a gloom off the way (not one the route needs) whose corridor runs straight for three or more bare tiles
  if (r.chance(rate.wander)) {
    const beats = [];
    cells.forEach((c, k) => {
      if (!c.enemy || c.crit || c.lock || c.enemy.boss || c.enemy.giant || !region.has(k) && !DIRS.some(([dx, dy]) => region.has(k + dx + dy * W))) return;
      const x = k % W, y = (k - x) / W, [dx, dy] = x % 2 ? [1, 0] : [0, 1], line = [k];
      for (const s of [-1, 1]) for (let n = 1; n <= 2; n++) { const a = x + dx * s * n, b = y + dy * s * n; if (a < 0 || b < 0 || a >= W || b >= H || !moverBare(world, b * W + a, true)) break; line[s < 0 ? 'unshift' : 'push'](b * W + a); }
      if (line.length >= 3) beats.push({ k, line });
    });
    if (beats.length) { const B = r.pick(beats); cells[B.k].enemy.walk = { beat: B.line, i: B.line.indexOf(B.k), dir: r.chance(0.5) ? 1 : -1 }; out.wander = 1; }
  }
  // a rolling boulder: one bare step of the way to the portal, with plain walls either side to roll in and out of
  if (r.chance(rate.roll)) {
    const wall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (() => { const c = cells[y * W + x]; return c.t === 'wall' && !c.out && !c.vault && !c.puzzle && !c.relic && !c.trial && !c.hole; })();
    const beat = new Set(cells.flatMap(c => c.enemy && c.enemy.walk ? c.enemy.walk.beat : []));
    const ok = pe.filter(e => { const k = e.y * W + e.x; if (!moverBare(world, k) || !region.has(k) || beat.has(k)) return false; const [dx, dy] = e.x % 2 ? [0, 1] : [1, 0]; return wall(e.x - dx, e.y - dy) && wall(e.x + dx, e.y + dy); });
    const n = Math.min(ok.length, world.size === 'wild' ? 2 : 1), picks = r.shuffle(ok.slice()).slice(0, n);
    if (picks.length) world.rollers = picks.map(e => { const [dx, dy] = e.x % 2 ? [0, 1] : [1, 0], a = (e.y - dy) * W + e.x - dx, b = (e.y + dy) * W + e.x + dx; cells[a].hole = cells[b].hole = true; return { a, k: e.y * W + e.x, b }; });
  }
  // a lost little: on a quiet tile the plan reaches, in a dead end where there is one; not in a journey errand's world
  if (!errand && r.chance(rate.lost)) {
    const ok = [...region.keys()].filter(k => moverBare(world, k) && (k % W) % 2 === 0 && ((k - k % W) / W) % 2 === 0 && !(world.rollers || []).some(o => o.k === k) && !cells.some(c => c.enemy && c.enemy.walk && c.enemy.walk.beat.includes(k)));
    const dead = k => DIRS.filter(([dx, dy]) => { const x = k % W + dx, y = (k - k % W) / W + dy; return x >= 0 && y >= 0 && x < W && y < H && cells[y * W + x].t !== 'wall'; }).length <= 1;
    const pool = ok.filter(dead).length ? ok.filter(dead) : ok;
    if (pool.length) { const k = r.pick(pool); cells[k].item = { k: 'lost', el: r.pick(ELS), seed: r.int(1, 99999) }; world.lost = { x: k % W, y: (k - k % W) / W }; }
  }
  return out;
}
/* ---------- trials (section 4.4.17): small sealed rooms that can be failed, but never the quest ---------- */
const TRIALS = { rune: { name: 'The rune lock', biome: 'stonesong' }, potion: { name: 'The potion pot', biome: 'emberfall' }, mirror: { name: 'Mirror light', biome: 'gloamglass' }, pools: { name: 'Tide pools', biome: 'tidehollow' }, song: { name: 'Stepping song', biome: 'cloudspire' }, boulder: { name: 'Boulder push', biome: 'mossroot' } };
const TRIAL_IDS = Object.keys(TRIALS), TRIAL_RATE = 1 / 3, TRIAL_TRIES = 3;
/* The rune lock: three different littles' kinds in an order, and three clues carved on stones around the world that
   between them leave only that order. A clue is one of: a kind's place, a kind in the lock but not in some place,
   one kind straight after another, one somewhere before another, two kinds both in the lock, or two kinds not in it. */
const RUNE_KINDS = ['ember', 'tide', 'stone', 'bloom', 'gale', 'glow'];
function runeFits(c, a) {
  const at = k => a.indexOf(k);
  if (c.t === 'pos') return a[c.i] === c.k;
  if (c.t === 'notpos') return at(c.k) >= 0 && a[c.i] !== c.k;
  if (c.t === 'next') return at(c.a) >= 0 && at(c.b) === at(c.a) + 1;
  if (c.t === 'before') return at(c.a) >= 0 && at(c.b) > at(c.a);
  if (c.t === 'in') return at(c.a) >= 0 && at(c.b) >= 0;
  if (c.t === 'out') return at(c.a) < 0 && at(c.b) < 0;
  return false;
}
const RUNE_ALL = (() => { const out = []; for (const a of RUNE_KINDS) for (const b of RUNE_KINDS) for (const c of RUNE_KINDS) if (a !== b && b !== c && a !== c) out.push([a, b, c]); return out; })();
function runeLeft(clues) { return RUNE_ALL.filter(a => clues.every(c => runeFits(c, a))); }
function runeLock(r) {
  const ans = r.shuffle(RUNE_KINDS.slice()).slice(0, 3), out = RUNE_KINDS.filter(k => !ans.includes(k)), pool = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i !== j) pool.push({ t: 'notpos', k: ans[i], i: j }); if (i < j) { pool.push({ t: 'before', a: ans[i], b: ans[j] }); pool.push({ t: 'in', a: ans[i], b: ans[j] }); } }
  for (let i = 0; i < 2; i++) pool.push({ t: 'next', a: ans[i], b: ans[i + 1] });
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) pool.push({ t: 'out', a: out[i], b: out[j] });
  // the softest set of three that leaves one order; failing that, one clue that names a place
  for (let n = 0; n < 300; n++) { const set = r.shuffle(pool.slice()).slice(0, 3); if (runeLeft(set).length === 1) return { ans, clues: set }; }
  for (let n = 0; n < 300; n++) { const i = r.int(0, 2), set = [{ t: 'pos', k: ans[i], i }, ...r.shuffle(pool.slice()).slice(0, 2)]; if (runeLeft(set).length === 1) return { ans, clues: r.shuffle(set) }; }
  return { ans, clues: [{ t: 'pos', k: ans[0], i: 0 }, { t: 'pos', k: ans[1], i: 1 }, { t: 'pos', k: ans[2], i: 2 }] };
}
// how a try at the rune lock went, place by place: 'ok' right kind in the right place, 'near' in the lock but elsewhere, 'no' not in it
function runeMarks(ans, try_) { return try_.map((k, i) => ans[i] === k ? 'ok' : ans.includes(k) ? 'near' : 'no'); }
/* The potion pot: three berries, repeats allowed, that blend like paints into the colour in the steam. The mix is
   chosen from the berries in the pantry when the pot is first opened, so it can always be made. A try says how many of
   its berries are right (counted as a handful, so order does not matter) and whether it came out too warm, too cool or
   right for warmth. Berries are used up only by the right mix. */
const POTION_RGB = { ember: [236, 92, 52], tide: [58, 148, 232], stone: [146, 84, 222], bloom: [76, 196, 72], gale: [72, 218, 190], glow: [242, 204, 56] };
const POTION_WARM = { ember: 2, glow: 1, bloom: 0, gale: -1, stone: -1, tide: -2 };
const POTION_ALL = (() => { const out = []; for (let a = 0; a < 6; a++) for (let b = a; b < 6; b++) for (let c = b; c < 6; c++) out.push([ELS[a], ELS[b], ELS[c]]); return out; })();
function potionColour(mix) { const t = [0, 0, 0]; mix.forEach(el => POTION_RGB[el].forEach((v, i) => { t[i] += v / mix.length; })); return t.map(Math.round); }
function potionRight(ans, try_) { const left = ans.slice(); let n = 0; for (const el of try_) { const i = left.indexOf(el); if (i >= 0) { left.splice(i, 1); n++; } } return n; }
const potionWarmth = mix => mix.reduce((t, el) => t + POTION_WARM[el], 0);
// how a try went: berries right, and warm: 1 too warm, -1 too cool, 0 right for warmth
function potionMarks(ans, try_) { const d = potionWarmth(try_) - potionWarmth(ans); return { right: potionRight(ans, try_), warm: Math.sign(d) }; }
function potionPick(r, have) {
  const units = []; for (const el of ELS) for (let i = 0; i < Math.min(3, have[el] || 0); i++) units.push(el);
  if (units.length < 3) return null;
  return r.shuffle(units).slice(0, 3).sort((a, b) => ELS.indexOf(a) - ELS.indexOf(b));
}
/* Mirror light (Gloamglass): a lamp on the left edge of a small board shines east; mirrors turn the beam a quarter turn
   ('/' or '\\', flipped by a tap), rocks stop it, and it must reach the crystal. The board is made from a beam path, so
   it can always be lit, and its mirrors are then turned at random (never already right). Mirrors off the path are decoys. */
const MIRROR_W = 6, MIRROR_H = 5;
const MIRROR_TURN = { '/': { 1: 0, 0: 1, 3: 2, 2: 3 }, '\\': { 1: 2, 2: 1, 3: 0, 0: 3 } };   // headings 0 north, 1 east, 2 south, 3 west
const MIRROR_D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// where the beam goes: the cells it passes, and whether it reaches the crystal (or stops at a rock, the edge, or loops)
function mirrorBeam(B, turns) {
  const path = []; let x = 0, y = B.lamp, h = 1, seen = new Set();
  for (let n = 0; n < 80; n++) {
    path.push([x, y]); const k = y * MIRROR_W + x;
    if (x === B.crystal[0] && y === B.crystal[1]) return { path, lit: true, stop: 'crystal' };
    const m = B.mirrors.findIndex(q => q[0] === x && q[1] === y); if (m >= 0) h = MIRROR_TURN[turns[m]][h];
    const key = k * 4 + h; if (seen.has(key)) return { path, lit: false, stop: 'loop' }; seen.add(key);
    const nx = x + MIRROR_D[h][0], ny = y + MIRROR_D[h][1];
    if (nx < 0 || ny < 0 || nx >= MIRROR_W || ny >= MIRROR_H) return { path, lit: false, stop: 'edge' };
    if (B.rocks.some(q => q[0] === nx && q[1] === ny)) return { path, lit: false, stop: 'rock' };
    x = nx; y = ny;
  }
  return { path, lit: false, stop: 'loop' };
}
function mirrorBoard(r) {
  for (let n = 0; n < 400; n++) {
    const lamp = r.int(0, MIRROR_H - 1), used = new Set(), mirrors = [], ans = [];
    let x = 0, y = lamp, h = 1, ok = true; used.add(y * MIRROR_W + x);
    const turnsWanted = r.int(3, 4);
    for (let t = 0; t <= turnsWanted && ok; t++) {
      const run = r.int(1, 3);
      for (let i = 0; i < run; i++) { x += MIRROR_D[h][0]; y += MIRROR_D[h][1]; if (x < 0 || y < 0 || x >= MIRROR_W || y >= MIRROR_H || used.has(y * MIRROR_W + x)) { ok = false; break; } used.add(y * MIRROR_W + x); }
      if (!ok || t === turnsWanted) break;
      const nh = r.chance(0.5) ? (h + 1) % 4 : (h + 3) % 4, kind = MIRROR_TURN['/'][h] === nh ? '/' : '\\';
      if (x === 0 && y === lamp) { ok = false; break; }
      mirrors.push([x, y]); ans.push(kind); h = nh;
    }
    if (!ok || mirrors.length < 3 || (x === 0 && y === lamp) || mirrors.some(q => q[0] === x && q[1] === y)) continue;
    const crystal = [x, y], free = []; for (let k = 0; k < MIRROR_W * MIRROR_H; k++) if (!used.has(k)) free.push([k % MIRROR_W, (k - k % MIRROR_W) / MIRROR_W]);
    r.shuffle(free); const decoys = free.slice(0, r.int(1, 2)), rocks = free.slice(2, 2 + r.int(2, 4));
    decoys.forEach(q => { mirrors.push(q); ans.push(r.chance(0.5) ? '/' : '\\'); });
    const B = { lamp, crystal, mirrors, rocks };
    if (!mirrorBeam(B, ans).lit) continue;
    for (let m = 0; m < 60; m++) { const turns = ans.map(() => r.chance(0.5) ? '/' : '\\'); if (!mirrorBeam(B, turns).lit) return Object.assign(B, { turns, start: turns.slice() }); }
  }
  return null;
}
/* Tide pools (Tidehollow): three pools of different sizes, the largest full; pour one into another (until the one poured
   from is empty or the other is full) so that one pool holds exactly the amount asked. Each try has a few moves more
   than the fewest that do it. */
const POOL_SIZES = [[3, 5, 8], [4, 7, 11], [3, 7, 10], [5, 7, 12], [4, 9, 13], [2, 5, 9], [3, 8, 11], [5, 6, 11]];
function poolsPour(sizes, st, a, b) { if (a === b || !st[a] || st[b] >= sizes[b]) return null; const m = Math.min(st[a], sizes[b] - st[b]), out = st.slice(); out[a] -= m; out[b] += m; return out; }
function poolsLeast(sizes, start, goal) {
  const seen = new Map([[start.join(), 0]]), qu = [start];
  while (qu.length) { const st = qu.shift(), d = seen.get(st.join()); if (st.includes(goal)) return d; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const nx = poolsPour(sizes, st, a, b); if (nx && !seen.has(nx.join())) { seen.set(nx.join(), d + 1); qu.push(nx); } } }
  return -1;
}
function poolsPuzzle(r) {
  for (let n = 0; n < 200; n++) {
    const sizes = r.pick(POOL_SIZES), start = [0, 0, sizes[2]], goal = r.int(1, sizes[2] - 1);
    if (sizes.includes(goal)) continue;
    const d = poolsLeast(sizes, start, goal); if (d < 3 || d > 7) continue;
    return { sizes, start, st: start.slice(), goal, moves: d + 2, used: 0 };
  }
  return { sizes: [3, 5, 8], start: [0, 0, 8], st: [0, 0, 8], goal: 4, moves: 8, used: 0 };
}
/* Stepping song (Cloudspire): four pads; the wind plays a tune on them and the player steps it back. Round 1 is two
   notes, and each round adds one, to six notes in round 5. */
const SONG_PADS = 4, SONG_ROUNDS = 5;
function stepTune(r) { const tune = []; while (tune.length < SONG_ROUNDS + 1) { const p = r.int(0, SONG_PADS - 1); if (tune.length >= 2 && tune[tune.length - 1] === p && tune[tune.length - 2] === p) continue; tune.push(p); } return { tune, round: 1, step: 0 }; }
/* Boulder push (Mossroot): push the mossy boulders onto the plates on a small board. A boulder pushed onto slick moss
   slides on until something stops it (a wall, a boulder or the edge). The player never slides. Boards are made by
   search: a board is kept only if every boulder can be put on a plate, in at least five pushes. */
const BOULDER_W = 6, BOULDER_H = 5, BOULDER_D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function boulderPush(B, st, i, h) {   // st: { p: player cell, b: boulder cells }; pushes boulder i in heading h, or null
  const W = BOULDER_W, k = st.b[i], x = k % W, y = (k - x) / W, d = BOULDER_D[h];
  const free = (cx, cy) => cx >= 0 && cy >= 0 && cx < W && cy < BOULDER_H && !B.walls.includes(cy * W + cx) && !st.b.includes(cy * W + cx);
  let nx = x + d[0], ny = y + d[1]; if (!free(nx, ny)) return null;
  while (B.slick.includes(ny * W + nx) && free(nx + d[0], ny + d[1])) { nx += d[0]; ny += d[1]; }
  const b = st.b.slice(); b[i] = ny * W + nx; return { p: k, b };
}
function boulderReach(B, st) {   // the cells the player can walk to without pushing
  const W = BOULDER_W, seen = new Set([st.p]), qu = [st.p];
  while (qu.length) { const k = qu.shift(), x = k % W, y = (k - x) / W; for (const d of BOULDER_D) { const nx = x + d[0], ny = y + d[1], nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= BOULDER_H || seen.has(nk) || B.walls.includes(nk) || st.b.includes(nk)) continue; seen.add(nk); qu.push(nk); } }
  return seen;
}
const boulderDone = (B, st) => B.plates.every(k => st.b.includes(k));
// the fewest pushes that put every boulder on a plate from st, -1 if it cannot be done, -2 if not worked out within cap states
function boulderSolve(B, st, cap) {
  const W = BOULDER_W, norm = s => { const r = boulderReach(B, s); return [Math.min(...r), s.b.slice().sort((a, b) => a - b)]; };
  const key = s => { const [m, b] = norm(s); return m + '|' + b.join(); };
  if (boulderDone(B, st)) return 0;
  const seen = new Set([key(st)]); let front = [st], d = 0;
  while (front.length && seen.size < (cap || 60000)) {
    d++; const next = [];
    for (const s of front) {
      const r = boulderReach(B, s);
      for (let i = 0; i < s.b.length; i++) { const k = s.b[i], x = k % W, y = (k - x) / W;
        for (let h = 0; h < 4; h++) { const px = x - BOULDER_D[h][0], py = y - BOULDER_D[h][1]; if (px < 0 || py < 0 || px >= W || py >= BOULDER_H || !r.has(py * W + px)) continue;
          const n = boulderPush(B, s, i, h); if (!n) continue; if (boulderDone(B, n)) return d; const kk = key(n); if (seen.has(kk)) continue; seen.add(kk); next.push(n); } }
    }
    front = next;
  }
  return front.length ? -2 : -1;   // -2: the search ran out before it was sure
}
function boulderBoard(r) {
  const W = BOULDER_W, N = W * BOULDER_H;
  for (let n = 0; n < 300; n++) {
    const cells = r.shuffle([...Array(N).keys()]), walls = cells.slice(0, r.int(4, 6)), rest = cells.slice(walls.length);
    const plates = rest.slice(0, 3), boulders = rest.slice(3, 6), player = rest[6], slick = rest.slice(7, 7 + r.int(4, 6)).filter(k => !plates.includes(k));
    const B = { walls, slick, plates };
    // no boulder may start in a corner it cannot leave, or on a plate
    const st = { p: player, b: boulders };
    const least = boulderSolve(B, st, 40000);
    if (least >= 5 && least <= 14) return Object.assign(B, { start: { p: player, b: boulders.slice() }, least });
  }
  return null;
}
/* A little is scared of a gloom (a boss too) that scares its main kind, and will not go near it. */
function scared(enemy, kind) { return GLOOMS[enemy.g].scares === kind; }
function fightCost(enemy, kinds, ring) {
  if (typeof kinds === 'string') kinds = [kinds];
  let c = enemy.tough;
  if (kinds.includes(GLOOMS[enemy.g].weak)) c--;
  if (kinds.includes('ember')) c--;
  if (ring) c--;
  return Math.max(1, c);
}

/* ---------- bonus worlds: each is built from a seed and checked to be fair, like every world ---------- */
const SECRET_RATE = 0.25;   // how many worlds hide a secret door
const EGG_CHANCE = 0.35;   // how many ordinary worlds may hold an egg: with the places an egg can lie, about one quest in six
const TOOL_PLENTY = 3, TOOL_KEEP = 25 / 45;   // a chest holds a tool 45% of the time, or 25% when 3 or more of it are held
const VAULT_RATE = 0.3;   // how many worlds hide a treasure vault, once vaults have begun
const VAULT_TOOLS = ['key', 'seed', 'bell', 'lantern'];   // what can lock a vault
/* Two-step puzzles: each step takes a different thing, and the order matters. 'fly' is a flier in the party (a Gale
   little, or one wearing a feather); the others are tools. */
const PUZZLES = {
  chest: { name: 'Sunken chest', steps: ['bell', 'fly'] },
  cave: { name: 'Dark cave', steps: ['lantern', 'seed'] }
};
const PUZZLE_IDS = Object.keys(PUZZLES), PUZZLE_RATE = 0.25;
/* Keepsake places: a song door (played on chime stones) and a starfruit shrine. */
const RELIC_IDS = ['song', 'shrine'], RELIC_RATE = 0.25;
/* Starfall: what falls, when it reaches the cloud (t, in seconds) and where (x, from 0 to 1 across the sky).
   Each mote or shard can be reached from the one before at the cloud's assumed speed, and a gloom is never on the
   straight line between two of them, so a perfect run always exists. */
const STARFALL = { secs: 60, speed: 0.8, reach: 0.13, clear: 0.3 };
function genStarfall(seed, kinds) {
  const r = RNG(seed), drops = []; let t = 1.6, x = 0.5, n = 0; kinds = kinds || [];
  while (t < STARFALL.secs) {
    const gap = 0.45 + r.f() * 0.5, nx = clamp(x + (r.f() * 2 - 1) * STARFALL.speed * gap, 0.1, 0.9);
    if (n > 4 && r.chance(0.11)) { const mid = (x + nx) / 2, gx = mid + (mid > 0.5 ? -1 : 1) * (STARFALL.clear + r.f() * 0.15); if (gx >= 0.06 && gx <= 0.94) drops.push({ t: t + gap / 2, x: gx, k: 'gloom', g: r.int(0, GLOOMS.length - 1) }); }
    t += gap; x = nx; n++;
    drops.push(r.chance(0.08) ? { t, x, k: 'shard' } : { t, x, k: 'mote', el: kinds.length && r.chance(0.4) ? r.pick(kinds) : r.pick(ELS) });
  }
  return { seed, drops, secs: STARFALL.secs };
}
/* What a run is worth: a stardust for every five points, one more for each shard, never fewer than 10. */
function starfallPay(points, shards) { return clamp(Math.floor(points / 5) + shards, 10, 30); }

/* A bonus world that needs three littles borrows wild ones when the party is smaller: of kinds the party lacks. */
function fillParty(seed, party) {
  const r = RNG((seed ^ 0x77a11) >>> 0), out = party.slice(0, 3).map(k => k.slice()), have = new Set(out.flat());
  const spare = r.shuffle(ELS.filter(k => !have.has(k)).concat(r.shuffle(ELS.slice())));
  while (out.length < 3) out.push([spare[out.length]]);
  return out;
}
/* Night garden: three littles stand on a 5 by 5 bed so that every bud is reached by a little of the bud's kind.
   Each kind reaches in its own pattern. The littles are placed first and buds set only on tiles they reach, so an
   answer always exists; every other way of placing them is then counted, and a garden with just one answer kept. */
const GARDEN_N = 5;
const GARDEN_REACH = { ember: [[1, 0], [-1, 0], [0, 1], [0, -1]], glow: [[1, 1], [-1, 1], [1, -1], [-1, -1]], stone: [[2, 0], [-2, 0], [0, 2], [0, -2]], bloom: [[-1, -1], [0, -1], [1, -1]], tide: 'row', gale: 'col' };
function gardenReach(kind, x, y, tx, ty) { const R = GARDEN_REACH[kind]; return R === 'row' ? ty === y && tx !== x : R === 'col' ? tx === x && ty !== y : R.some(([dx, dy]) => x + dx === tx && y + dy === ty); }
/* Which buds are open with the pieces where they stand. at[i] is { x, y }, or null for a piece not yet placed. */
function gardenOpen(g, at) { return g.buds.map(b => g.pieces.some((ks, i) => at[i] && ks.includes(b.k) && gardenReach(b.k, at[i].x, at[i].y, b.x, b.y))); }
/* How many different answers a garden has, counting up to limit. Littles with the same kinds are interchangeable. */
function gardenWays(g, limit) {
  const N = GARDEN_N, bud = new Set(g.buds.map(b => b.y * N + b.x)), free = []; for (let k = 0; k < N * N; k++) if (!bud.has(k)) free.push({ x: k % N, y: (k - k % N) / N });
  const same = {}; g.pieces.forEach(ks => { const id = ks.slice().sort().join(); same[id] = (same[id] || 0) + 1; });
  const sym = Object.values(same).reduce((m, n) => m * [1, 1, 2, 6][n], 1); let n = 0;
  // for each little, the buds it would open from each free tile, as bits
  const m = g.pieces.map(ks => free.map(f => g.buds.reduce((v, d, j) => v | (ks.includes(d.k) && gardenReach(d.k, f.x, f.y, d.x, d.y) ? 1 << j : 0), 0))), full = (1 << g.buds.length) - 1, F = free.length;
  for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) { if (a === b) continue; const ab = m[0][a] | m[1][b]; for (let c = 0; c < F; c++) if (c !== a && c !== b && (ab | m[2][c]) === full && ++n >= limit * sym) return limit; }
  return n / sym;
}
function genGarden(seed, party) {
  const N = GARDEN_N, pieces = fillParty(seed, party); let best = null;
  for (let a = 0; a < 240; a++) {
    const r = RNG((seed + a * 7919) >>> 0), cells = r.shuffle([...Array(N * N).keys()]), at = cells.slice(0, 3).map(k => ({ x: k % N, y: (k - k % N) / N }));
    const taken = new Set(cells.slice(0, 3)), buds = []; let ok = true;
    pieces.forEach((ks, i) => {
      const reach = []; for (let k = 0; k < N * N; k++) { if (taken.has(k)) continue; const x = k % N, y = (k - x) / N, kk = ks.filter(z => gardenReach(z, at[i].x, at[i].y, x, y)); if (kk.length) reach.push({ x, y, k: r.pick(kk) }); }
      const mine = r.shuffle(reach).slice(0, r.int(2, 3)); if (mine.length < 2) ok = false; mine.forEach(b => { taken.add(b.y * N + b.x); buds.push(b); });
    });
    if (!ok) continue;
    const g = { seed, N, pieces, buds, answer: at }; g.ways = gardenWays(g, 4);
    if (!best || g.ways < best.ways) best = g; if (g.ways === 1) break;
  }
  return best;
}
/* What a garden gives: a berry for every two buds of a kind, rounded up, and 8 stardust. */
function gardenPay(g) { const berries = {}, n = {}; g.buds.forEach(b => { n[b.k] = (n[b.k] || 0) + 1; }); for (const k in n) berries[k] = Math.ceil(n[k] / 2); return { dust: 8, berries }; }

/* Hide and seek: a scene three screens wide with nine hiding places along it. Five littles hide, each behind a
   place of its own: the party, and wild littles to make up the five. Each shows at least three tenths of itself,
   over the top or round one side, so it can always be spotted. */
const HIDE = { screens: 3, hiders: 5, props: 9, least: 0.3 };
function genHide(seed, party) {
  const r = RNG(seed), n = HIDE.props, props = [];
  for (let i = 0; i < n; i++) props.push({ x: 0.22 + i * (HIDE.screens - 0.44) / (n - 1) + (r.f() - 0.5) * 0.14, t: r.pick(['one', 'one', 'clump', 'clump', 'pool']), s: 0.9 + r.f() * 0.3, seed: r.int(1, 2147483646) });
  const hiders = r.shuffle(props.map((_, i) => i)).slice(0, HIDE.hiders).map((p, i) => {
    const mine = party[i]; return { prop: p, kinds: mine ? mine.slice() : [r.pick(ELS)], wild: !mine, seed: r.int(1, 2147483646), peek: props[p].t === 'pool' ? 'up' : r.pick(['up', 'up', 'left', 'right']), show: HIDE.least + r.f() * 0.2 };
  });
  const wild = hiders.filter(h => h.wild);
  return { seed, props, hiders, egg: wild.length ? r.pick(wild).kinds[0] : null };
}

/* Starweave: fourteen stars on the outline of a little, ears included, taken in order round it. A thread joins
   them in one line, may only stretch so far from star to star, and may not cross itself. Going round the outline
   is always such a line, whichever star it starts from. Sizes are in units of the little's own size. */
const WEAVE = { stretch: 1.3 };
const cubicAt = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
function weaveStars(seed, shape) {
  const r = RNG(seed), w = 0.5 * shape.bw, h = 0.5 * shape.bh, t = shape.top, P = [-w, 0.25 * h], pts = [];
  const segs = [[P, [-w, -0.6 * h], [-w * t, -h], [0, -h]], [[0, -h], [w * t, -h], [w, -0.6 * h], [w, 0.25 * h]], [[w, 0.25 * h], [w, 0.85 * h], [0.6 * w, h], [0, h]], [[0, h], [-0.6 * w, h], [-w, 0.85 * h], P]];
  segs.forEach((s, i) => [1 / 3, 2 / 3, 1].forEach((u0, j) => {
    const u = j < 2 ? u0 + (r.f() - 0.5) * 0.12 : 1; pts.push({ x: cubicAt(s[0][0], s[1][0], s[2][0], s[3][0], u), y: cubicAt(s[0][1], s[1][1], s[2][1], s[3][1], u) });
    if (i < 2 && j === 0) pts.push({ x: (i ? 0.62 : -0.62) * w, y: -1.55 * h, ear: true });   // the tip of an ear
  }));
  let far = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; far = Math.max(far, Math.hypot(p.x - q.x, p.y - q.y)); });
  return { seed, pts, reach: far * WEAVE.stretch };
}
/* Do the threads a to b and c to d cross? Threads that only meet at a star they share do not. */
function threadsCross(a, b, c, d) {
  if (a === c || a === d || b === c || b === d) return false;
  const o = (p, q, s) => Math.sign((q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
/* Can the thread, which has visited the stars in path (by index), go on to star k? */
function weaveCan(g, path, k) {
  if (path.includes(k)) return false; if (!path.length) return true;
  const P = g.pts, a = P[path[path.length - 1]], b = P[k]; if (Math.hypot(a.x - b.x, a.y - b.y) > g.reach + 1e-9) return false;
  for (let i = 0; i + 1 < path.length; i++) if (threadsCross(a, b, P[path[i]], P[path[i + 1]])) return false;
  return true;
}

/* Skyglide: a flight of 45 seconds. Heights run from 0 at the top of the sky to 1 at the bottom, and everything on
   the way is placed by the second it is reached. Holding rises and letting go sinks; glideStep is the whole of the
   flying, shared by the game and the test. The dewdrops and wind rings lie on one line through the sky that never
   climbs or falls faster than half of what the flier can do, and storm clouds keep well clear of it. */
const GLIDE = { secs: 45, rise: 0.52, sink: 0.44, ease: 7, reach: 0.075, slope: 0.21, cloud: 0.085, cloudSecs: 0.3, clear: 0.27, ring: 3, top: 0.07, bottom: 0.93 };
function glideStep(s, hold, dt) {
  s.vy += ((hold ? -GLIDE.rise : GLIDE.sink) - s.vy) * Math.min(1, GLIDE.ease * dt); s.y += s.vy * dt;
  if (s.y < GLIDE.top) { s.y = GLIDE.top; s.vy = Math.max(0, s.vy); } if (s.y > GLIDE.bottom) { s.y = GLIDE.bottom; s.vy = Math.min(0, s.vy); }
  return s;
}
function genGlide(seed) {
  const r = RNG(seed), G = GLIDE, knots = [{ t: 0, y: 0.5 }, { t: 2.5, y: 0.5 }];
  while (knots[knots.length - 1].t < G.secs) {
    const a = knots[knots.length - 1], dt = 2 + r.f() * 1.6, most = G.slope * dt / 1.5;   // the eased curve between two knots is 1.5 times as steep at its middle
    let y = a.y + (r.f() * 2 - 1) * most; if (y < 0.2) y = a.y + r.f() * most; if (y > 0.8) y = a.y - r.f() * most;
    knots.push({ t: a.t + dt, y: clamp(y, 0.2, 0.8) });
  }
  const g = { seed, secs: G.secs, knots, dew: [], rings: [], clouds: [], chime: r.chance(0.35) };
  const ringAt = [0.22, 0.42, 0.62, 0.82].map(u => +(u * G.secs + (r.f() - 0.5) * 2).toFixed(2));
  for (let t = 3, run = 0; t < G.secs - 1.2; t += 0.4) {
    if (run <= 0) { if (r.chance(0.5)) { t += 0.5 + r.f() * 0.6; } run = r.int(5, 9); }
    run--; if (ringAt.some(x => Math.abs(x - t) < 0.35)) continue; g.dew.push({ t: +t.toFixed(2), y: glideLine(g, t) });
  }
  for (const t of ringAt) g.rings.push({ t, y: glideLine(g, t) });
  for (let t = 5; t < G.secs - 2; t += 2.2 + r.f() * 2.2) {
    const y0 = glideLine(g, t), up = y0 - G.clear - r.f() * 0.12, down = y0 + G.clear + r.f() * 0.12, ok = [up, down].filter(y => y > 0.1 && y < 0.9); if (!ok.length) continue;
    const y = r.pick(ok), near = [-0.6, -0.3, 0, 0.3, 0.6].every(d => Math.abs(glideLine(g, t + d) - y) >= G.clear); if (near) g.clouds.push({ t: +t.toFixed(2), y, seed: r.int(1, 1e6) });
  }
  return g;
}
/* The height of the line of dewdrops at second t. */
function glideLine(g, t) {
  const K = g.knots; if (t <= 0) return K[0].y; let i = 1; while (i < K.length - 1 && K[i].t < t) i++;
  const a = K[i - 1], b = K[i], u = clamp((t - a.t) / (b.t - a.t), 0, 1); return a.y + (b.y - a.y) * u * u * (3 - 2 * u);
}
const glidePay = dew => Math.floor(dew / 4) + 5;

/* Wanderlings: five small creatures leave a burrow and walk in a straight line. One that cannot go on turns right
   (or left, or back, whichever is open first). Three littles are placed to steer them to their nest. Tiles are
   '.' open ground, '#' rock, and 'e' brambles, 't' a pool and 'b' a gap, each of which only opens while a little
   of its kind stands in it. A Pebblit blocks its tile like a rock. A Zephyrmoth's tile sends them the way it
   faces. A Lanternbug draws any wanderling that can see it along a clear row or column, once.
   Directions are 0 east, 1 south, 2 west, 3 north, so a right turn is one more. */
const WANDER = { W: 6, H: 7, n: 5, steps: 120 };
const WDIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], WANDER_OPENS = { e: 'ember', t: 'tide', b: 'bloom' };
/* Where the wanderlings walk with the littles placed as put: [{x, y, d} or null] by piece. */
function wanderWalk(g, put) {
  const W = WANDER.W, H = WANDER.H, at = (x, y) => put.findIndex(p => p && p.x === x && p.y === y), has = (i, k) => i >= 0 && g.pieces[i].includes(k);
  const shut = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return true; const c = g.cells[y * W + x], i = at(x, y); return c === '#' || has(i, 'stone') || (c !== '.' && !has(i, WANDER_OPENS[c])); };
  let x = g.start.x, y = g.start.y, d = g.start.d, seen = 0; const path = [{ x, y, d }], been = new Set();
  for (let n = 0; n < WANDER.steps; n++) {
    if (x === g.home.x && y === g.home.y) return { home: true, path, why: 'home' };
    const here = at(x, y); if (has(here, 'glow')) seen |= 1 << here;
    put.forEach((p, i) => {
      if (!p || !has(i, 'glow') || has(i, 'stone') || seen & (1 << i) || (p.x !== x && p.y !== y) || (p.x === x && p.y === y)) return;
      const dx = Math.sign(p.x - x), dy = Math.sign(p.y - y); let cx = x + dx, cy = y + dy; while ((cx !== p.x || cy !== p.y) && !shut(cx, cy)) { cx += dx; cy += dy; }
      if (cx === p.x && cy === p.y && !shut(cx, cy)) d = WDIRS.findIndex(v => v[0] === dx && v[1] === dy);
    });
    if (has(here, 'gale')) d = put[here].d || 0;
    const go = [d, (d + 1) % 4, (d + 3) % 4, (d + 2) % 4].find(k => !shut(x + WDIRS[k][0], y + WDIRS[k][1]));
    if (go === undefined) return { home: false, path, why: 'stuck' };
    const key = x + ',' + y + ',' + go + ',' + seen; if (been.has(key)) return { home: false, path, why: 'loop' }; been.add(key);
    d = go; x += WDIRS[d][0]; y += WDIRS[d][1]; path.push({ x, y, d });
  }
  return { home: false, path, why: 'loop' };
}
/* May piece i stand on this tile? Never on the burrow, the nest or a rock, and in brambles, a pool or a gap only
   when it is of the kind that opens them. */
function wanderCan(g, i, x, y) {
  if (x < 0 || y < 0 || x >= WANDER.W || y >= WANDER.H || (x === g.start.x && y === g.start.y) || (x === g.home.x && y === g.home.y)) return false;
  const c = g.cells[y * WANDER.W + x]; return c === '.' || (c !== '#' && g.pieces[i].includes(WANDER_OPENS[c]));
}
function genWander(seed, party) {
  const W = WANDER.W, H = WANDER.H, pieces = fillParty(seed, party), inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H; let spare = null;
  for (let a = 0; a < 900; a++) {
    const r = RNG((seed + a * 7919) >>> 0), roles = pieces.map(ks => ks.includes('stone') ? 'stone' : r.pick(ks)), free = roles.filter(k => k === 'gale' || k === 'glow').length;
    // a way through: straight runs joined by corners, never over its own tiles
    const start = { x: r.int(0, W - 1), y: r.int(0, H - 1), d: r.int(0, 3) }, used = new Set([start.y * W + start.x]), route = [{ x: start.x, y: start.y }], corners = []; let x = start.x, y = start.y, d = start.d, lefts = 0, ok = true;
    const want = r.int(3, 5);
    for (let s = 0; s <= want && ok; s++) {
      const len = r.int(s === want ? 1 : 2, 4); let made = 0;
      for (let k = 0; k < len; k++) { const nx = x + WDIRS[d][0], ny = y + WDIRS[d][1]; if (!inside(nx, ny) || used.has(ny * W + nx)) break; x = nx; y = ny; used.add(y * W + x); route.push({ x, y, seg: s }); made++; }
      if (!made) { ok = false; break; }
      if (s < want) { const left = lefts < free && r.chance(0.4); if (left) lefts++; corners.push({ x, y, d, to: (d + (left ? 3 : 1)) % 4, left, i: route.length - 1 }); d = (d + (left ? 3 : 1)) % 4; }
    }
    if (!ok || route.length < 9) continue;
    const home = { x, y }, cells = Array(W * H).fill('.'), answer = [null, null, null], ahead = c => ({ x: c.x + WDIRS[c.d][0], y: c.y + WDIRS[c.d][1] }), openAhead = c => { const p = ahead(c); return inside(p.x, p.y) && !used.has(p.y * W + p.x); };
    const taken = new Set(), mids = r.shuffle(route.map((p, i) => i).filter(i => i > 0 && i < route.length - 1 && !corners.some(c => c.i === i)));
    // the littles that steer take corners first, left turns before right ones
    for (const [i, role] of roles.entries()) {
      if (role !== 'gale' && role !== 'glow') continue;
      const c = corners.find(c => !c.by && c.left) || r.shuffle(corners.filter(c => !c.by && openAhead(c)))[0] || r.shuffle(corners.filter(c => !c.by))[0]; if (!c) { ok = false; break; }
      c.by = role;
      if (role === 'gale') answer[i] = { x: c.x, y: c.y, d: c.to };
      else { const run = []; for (let k = c.i + 1; k < route.length - 1 && route[k].seg === route[c.i + 1].seg; k++) run.push(route[k]); if (!run.length) { ok = false; break; } const p = r.pick(run); answer[i] = { x: p.x, y: p.y, d: 0 }; }
      if (taken.has(answer[i].y * W + answer[i].x)) { ok = false; break; } taken.add(answer[i].y * W + answer[i].x);
    }
    for (const [i, role] of roles.entries()) {
      if (!ok || role !== 'stone') continue; const c = r.shuffle(corners.filter(c => !c.by && !c.left && openAhead(c) && !taken.has(ahead(c).y * W + ahead(c).x)))[0]; if (!c) { ok = false; break; }
      c.by = 'stone'; const p = ahead(c); answer[i] = { x: p.x, y: p.y, d: 0 }; taken.add(p.y * W + p.x);
    }
    for (const [i, role] of roles.entries()) {
      if (!ok || answer[i]) continue; const m = mids.find(k => !taken.has(route[k].y * W + route[k].x)); if (m === undefined) { ok = false; break; }
      const p = route[m]; cells[p.y * W + p.x] = { ember: 'e', tide: 't', bloom: 'b' }[role]; answer[i] = { x: p.x, y: p.y, d: 0 }; taken.add(p.y * W + p.x);
    }
    // every other corner is a right turn in front of a rock, or the edge
    for (const c of corners) { if (!ok || c.by) continue; const p = ahead(c); if (c.left || (inside(p.x, p.y) && (used.has(p.y * W + p.x) || taken.has(p.y * W + p.x)))) { ok = false; break; } if (inside(p.x, p.y)) cells[p.y * W + p.x] = '#'; }
    if (!ok) continue;
    for (let k = r.int(3, 6), t = 0; k > 0 && t < 60; t++) { const q = r.int(0, W * H - 1); if (used.has(q) || taken.has(q) || cells[q] !== '.') continue; cells[q] = '#'; k--; }
    const g = { seed, pieces, cells: cells.join(''), start, home, answer, strict: true };
    const way = wanderWalk(g, answer); if (!way.home || way.path.length < 9) continue;
    if (!spare) spare = Object.assign({}, g, { strict: false });
    if (wanderWalk(g, [null, null, null]).home || answer.some((_, i) => wanderWalk(g, answer.map((p, j) => j === i ? null : p)).home)) continue;   // every little must be needed
    g.steps = wanderWalk(g, answer).path.length - 1; return g;
  }
  if (spare) spare.steps = wanderWalk(spare, spare.answer).path.length - 1;
  return spare;
}

/* ---------- the garden: a place of the player's own, grown from its creature's seed ---------- */
/* Six plain flowers, one per kind, and below them the fifteen crosses of two kinds: 21 in all. A plain flower needs
   its own kind of little at every step; a cross needs its two kinds in turn. `pre` and `suf` make the names. */
const FLOWERS = {
  ember: { name: 'Emberflare', pre: 'Ember', suf: 'flare', shape: 'flame', hue: 14, n: 6, job: 'warms the soil' },
  tide: { name: 'Dewcup', pre: 'Dew', suf: 'cup', shape: 'cup', hue: 198, n: 5, job: 'waters it' },
  stone: { name: 'Quartzrose', pre: 'Quartz', suf: 'rose', shape: 'facet', hue: 266, n: 6, job: 'loosens the soil' },
  bloom: { name: 'Fernstar', pre: 'Fern', suf: 'star', shape: 'round', hue: 330, n: 7, job: 'coaxes it along' },
  gale: { name: 'Breezebell', pre: 'Breeze', suf: 'bell', shape: 'frill', hue: 168, n: 6, job: 'fans it with a breeze' },
  glow: { name: 'Lanternlily', pre: 'Lantern', suf: 'lily', shape: 'star', hue: 48, n: 6, job: 'shines on it' }
};
/* A flower is named by its kind, or by its two kinds in the order of ELS joined with a plus: 'ember+tide'. */
const flowerId = (x, y) => x === y ? x : ELS.indexOf(x) < ELS.indexOf(y) ? x + '+' + y : y + '+' + x;
for (const el of ELS) { FLOWERS[el].a = FLOWERS[el].b = el; }
ELS.forEach((a, i) => ELS.slice(i + 1).forEach(b => { FLOWERS[a + '+' + b] = { name: FLOWERS[a].pre + FLOWERS[b].suf, a, b, shape: FLOWERS[a].shape, hue: FLOWERS[a].hue, n: FLOWERS[a].n }; }));
const FLOWER_IDS = Object.keys(FLOWERS);
/* The seed two blooms side by side make: their own kind if they are alike, a cross if both are plain, or none. A
   cross only ever mixes two kinds, so a crossed flower crosses with nothing but its own kind. */
const crossOf = (x, y) => x === y ? x : FLOWERS[x].a === FLOWERS[x].b && FLOWERS[y].a === FLOWERS[y].b ? flowerId(x, y) : null;
/* The kind of little a flower needs before the step from stage st: a cross's two kinds take turns. A lily, which is
   any flower with Glow in it, needs a Glow little's light for its last step, and its bud opens only after dark. */
const isLily = id => FLOWERS[id].a === 'glow' || FLOWERS[id].b === 'glow';
const flowerNeed = (id, st) => st === 2 && isLily(id) ? 'glow' : st % 2 ? FLOWERS[id].b : FLOWERS[id].a;
const FLOWER_STAGES = ['seed', 'sprout', 'bud', 'bloom'];
/* W and H in tiles: a grid of COLS by ROWS glades, each CELL tiles across, inside a hedge. GROW is how long a tended
   flower takes to reach its next stage; after HELP of waiting, a little of the right kind tends it unasked. Two
   blooms side by side make a seed after CROSS if the player has a Gale little to carry the pollen, or after BREEZE.
   Round that garden, PAD tiles of hedge to the left, right and top hold HIDES hidden places. A wild flower has a
   seed to spare every WILD_DAYS days, and a seed pod holds POD seeds. MORE hidden places came later: one that opens
   only at night and one that opens only in its season. Night in the garden runs from DUSK to DAWN by the local clock. */
const GROUNDS = { W: 17, H: 22, CELL: 5, COLS: 3, ROWS: 4, BEDS: [3, 3, 2, 2], GROW: 40 * 60000, HELP: 60 * 60000, CROSS: 60 * 60000, BREEZE: 24 * 60 * 60000, PAD: 4, HIDES: 4, MORE: 2, WILD_DAYS: 3, POD: 3, DUSK: 20, DAWN: 6 };
/* The three ways a hidden place is shut, and the four things one can hold. */
const HIDE_KINDS = {
  over: { name: 'Overgrown' },      // brambles or a boulder: a little of the right kind in the party clears it
  vines: { name: 'Walk-through' },  // it only looks solid: fireflies give it away
  lock: { name: 'Flower lock' },    // a stone door that opens while a certain flower is in bloom in the garden
  night: { name: 'Night only' },    // moonflowers across the way in, which open after dark
  season: { name: 'Season only' }   // an arch of twigs that comes to life in one season of the year
};
const GARDEN_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/* The garden is six quarters, one for each region of the journey in the order of BIOMES. Each is a garden of its own,
   made by genGrounds from the creature's seed and the quarter's number. The first is the garden every player starts
   with; a quarter's far gate leads on to the next. */
const QUARTERS = 6;
const quarterSeed = (seed, q) => q ? Math.imul((seed ^ (q * 0x2545f491)) >>> 0, 0x85ebca6b) >>> 0 : seed >>> 0;
const isNightHour = h => h >= GROUNDS.DUSK || h < GROUNDS.DAWN;
/* The first moment at or after ts that is night by the local clock: ts itself, or dusk that day. */
function nightFrom(ts) { const d = new Date(ts); if (isNightHour(d.getHours())) return ts; d.setHours(GROUNDS.DUSK, 0, 0, 0); return d.getTime(); }
const HIDE_PRIZES = { beds: 'Two more patches of soil.', rich: 'A patch of rich soil: whatever grows in it opens glimmering.', wild: 'A wild flower grows here, with a seed to spare now and then.', pod: 'A seed pod, full of seeds.' };
const groundsWalk = (g, x, y) => x >= 0 && y >= 0 && x < g.W && y < g.H && '.,G'.includes(g.rows[y][x]);
/* Every tile that can be walked to from (sx, sy), each with the tile it was reached from. */
function groundsFlood(g, sx, sy) {
  const prev = new Map(), k0 = sy * g.W + sx, q = [k0]; prev.set(k0, -1);
  for (let i = 0; i < q.length; i++) { const k = q[i], x = k % g.W, y = (k - x) / g.W; for (const [dx, dy] of DIRS) { const nk = (y + dy) * g.W + x + dx; if (!prev.has(nk) && groundsWalk(g, x + dx, y + dy)) { prev.set(nk, k); q.push(nk); } } }
  return prev;
}
/* Opens hidden place i for good: its way in becomes path. */
function groundsOpen(g, i) { const d = g.hides[i].door; g.rows[d.y] = g.rows[d.y].slice(0, d.x) + ',' + g.rows[d.y].slice(d.x + 1); return g; }
const inHide = (h, x, y) => x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1;
/* What is wrong with a garden, or '' when all of it can be walked and every bed can be reached. With its hidden
   places shut, none of them can be reached and nothing else is cut off; with them open, all of it can be walked. */
function groundsProblem(g) {
  const hides = g.hides || [], shut = groundsFlood(g, g.start.x, g.start.y);
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) { const hid = hides.some(h => inHide(h, x, y)); if (groundsWalk(g, x, y) && !hid && !shut.has(y * g.W + x)) return 'a tile that cannot be walked to'; if (hid && shut.has(y * g.W + x)) return 'a hidden place that is not shut'; }
  const o = { W: g.W, H: g.H, rows: g.rows.slice(), hides }; hides.forEach((h, i) => groundsOpen(o, i));
  const seen = groundsFlood(o, g.start.x, g.start.y), near = p => DIRS.some(([dx, dy]) => seen.has((p.y + dy) * g.W + p.x + dx)); let walk = 0;
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (groundsWalk(o, x, y)) { walk++; if (!seen.has(y * g.W + x)) return 'a tile that cannot be walked to'; }
  if (g.soils.length !== GROUNDS.BEDS.reduce((a, b) => a + b, 0) + hides.reduce((a, h) => a + h.beds.length, 0)) return 'too few beds';
  for (const s of g.soils) { if (g.rows[s.y][s.x] !== 's') return 'a bed that is not soil'; if (!near(s)) return 'a bed that cannot be reached'; }
  for (const h of hides) { if (g.rows[h.door.y][h.door.x] !== 'D') return 'a hidden place with no way in'; if (!shut.has(h.at.y * g.W + h.at.x)) return 'a way in that cannot be walked up to'; if (h.thing && !near(h.thing)) return 'a find that cannot be reached'; }
  if (g.far && (g.rows[g.far.y][g.far.x] !== 'N' || !shut.has(g.farAt.y * g.W + g.farAt.x))) return 'a far gate that cannot be walked up to';
  if (!seen.has(g.gate.y * g.W + g.gate.x)) return 'no way to the gate';
  return walk < 90 ? 'too little room' : '';
}
/* The same seed always gives the same garden, and a bed keeps its number, so what is planted stays put. */
function genGrounds(seed) {
  for (let a = 0; a < 60; a++) { const g = tryGrounds((seed + a * 7919) >>> 0); if (g) return hideGrounds(g, seed >>> 0); }
  return hideGrounds(tryGrounds(seed >>> 0, true), seed >>> 0);
}
/* Sets the garden that tryGrounds made inside a wider hedge and hides places in it: rooms of three tiles by three
   behind the left, right and top of the old outer hedge, each with one way in. It rolls its own numbers and adds
   its beds after the others, so the garden inside, and every bed's number, stay as they were. */
function hideGrounds(b, seed) {
  const P = GROUNDS.PAD, W = b.W + 2 * P, H = b.H + P, r = RNG((seed ^ 0x5ec2e7) >>> 0), t = [], mv = p => ({ x: p.x + P, y: p.y + P });
  for (let y = 0; y < H; y++) { t.push(new Array(W).fill('#')); if (y >= P) for (let x = 0; x < b.W; x++) t[y][x + P] = b.rows[y - P][x]; }
  const soils = b.soils.map(mv), open = ch => ch === '.' || ch === ',', cands = [];
  const cand = (side, x, y, dx, dy, along) => { const a = t[y + dy][x + dx]; if (open(a) || a === '#' && open(t[y + 2 * dy][x + 2 * dx])) cands.push({ side, x, y, dx, dy, along }); };
  for (let y = P + 2; y <= P + b.H - 3; y++) { cand(0, P, y, 1, 0, y); cand(1, P + b.W - 1, y, -1, 0, y); }
  for (let x = P + 2; x <= P + b.W - 3; x++) cand(2, x, P, 0, 1, x);
  r.shuffle(cands); const picked = [];
  for (const c of cands) { if (picked.length >= GROUNDS.HIDES) break; if (picked.every(p => p.side !== c.side || Math.abs(p.along - c.along) >= 5)) picked.push(c); }
  const kinds = r.shuffle(['over', 'vines', 'lock', r.chance(0.5) ? 'over' : 'vines']), prizes = r.shuffle(Object.keys(HIDE_PRIZES));
  const room = (c, kind, prize, r) => {
    const cx = c.x - 2 * c.dx, cy = c.y - 2 * c.dy, at = { x: c.x + c.dx, y: c.y + c.dy };
    const h = { kind, prize, door: { x: c.x, y: c.y }, at, x0: cx - 1, y0: cy - 1, x1: cx + 1, y1: cy + 1, beds: [] };
    for (let y = h.y0; y <= h.y1; y++) for (let x = h.x0; x <= h.x1; x++) t[y][x] = '.';
    t[c.y][c.x] = 'D'; if (t[at.y][at.x] === '#') t[at.y][at.x] = ',';
    if (kind === 'over') h.ob = r.chance(0.5) ? 'bramble' : 'boulder';   // cleared by an Ember or a Stone little, as in a quest
    if (kind === 'lock') h.el = r.pick(ELS);                              // the flower that opens it
    if (prize === 'beds' || prize === 'rich') for (let k = prize === 'beds' ? -1 : 0; k <= 0; k++) { t[cy - 1][cx + k] = 's'; h.beds.push(soils.length); soils.push(prize === 'rich' ? { x: cx + k, y: cy - 1, rich: true } : { x: cx + k, y: cy - 1 }); }
    else { h.thing = { x: cx, y: cy - 1 }; t[cy - 1][cx] = prize === 'wild' ? 'W' : 'P'; if (prize === 'wild') h.wild = r.pick(ELS); else { h.pod = []; for (let k = 0; k < GROUNDS.POD; k++) h.pod.push(r.pick(ELS)); } }
    return h;
  };
  const hides = picked.map((c, i) => room(c, kinds[i], prizes[i], r));
  // two more, added later: they roll numbers of their own and come after the first four, which stay as they were
  const r2 = RNG((seed ^ 0x77a1c3) >>> 0), more = [];
  for (const c of cands) { if (more.length >= GROUNDS.MORE) break; if (!picked.includes(c) && picked.concat(more).every(p => p.side !== c.side || Math.abs(p.along - c.along) >= 5)) more.push(c); }
  more.forEach((c, i) => { const h = room(c, i ? 'season' : 'night', i ? 'wild' : 'beds', r2); if (i) { h.season = r2.pick(GARDEN_SEASONS); h.wild = r2.pick(FLOWER_IDS.filter(id => FLOWERS[id].a !== FLOWERS[id].b)); } hides.push(h); });
  // the far gate, in the top of the old hedge: the way on to the next quarter. Its own numbers again, and clear of any hidden place
  const r3 = RNG((seed ^ 0x3c6ef372) >>> 0), tops = []; let far = null, farAt = null;
  for (const gap of [2, 1]) {   // two tiles clear of a hidden place's way in where it can be, else one
    if (tops.length) break;
    for (let x = P + 1; x <= P + b.W - 2; x++) {
      if (hides.some(h => h.door.y === P && Math.abs(h.door.x - x) < gap)) continue;
      let d = 1; while (d <= 6 && (t[P + d][x] === '#' || t[P + d][x] === 'T')) d++;   // how far in the first open ground lies: hedge and lone trees can be cut through
      if (d <= 6 && open(t[P + d][x])) tops.push({ x, d });
    }
  }
  if (tops.length) { const least = Math.min(...tops.map(c => c.d)), c = r3.pick(tops.filter(c => c.d === least)); far = { x: c.x, y: P }; farAt = { x: c.x, y: P + 1 }; t[P][c.x] = 'N'; for (let d = 1; d < c.d; d++) t[P + d][c.x] = ','; }
  return { W, H, rows: t.map(row => row.join('')), start: mv(b.start), gate: mv(b.gate), soils, hides, far, farAt, plain: b.plain, seed };
}
function tryGrounds(seed, plain) {
  const r = RNG(seed), { W, H, CELL, COLS, ROWS } = GROUNDS, t = []; for (let y = 0; y < H; y++) t.push(new Array(W).fill('#'));
  const mid = (i, j) => ({ x: 1 + CELL * i + 2, y: 1 + CELL * j + 2 }), glades = [];
  // glades: each fills its part of the grid, less a hedge on any side. Two glades with no hedge between them make one lawn
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x0 = 1 + CELL * i, y0 = 1 + CELL * j, in1 = () => plain || !r.chance(0.35) ? 0 : 1, l = in1(), rt = in1(), u = in1(), d = in1();
    const G = { i, j, x0: x0 + l, x1: x0 + CELL - 1 - rt, y0: y0 + u, y1: y0 + CELL - 1 - d, used: 0 }; glades.push(G);
    for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) t[y][x] = '.';
  }
  // paths: a way from the gate's glade to every other, and two more so that the paths loop
  const id = (i, j) => j * COLS + i, home = { i: 1, j: ROWS - 1 }, seen = new Set([id(home.i, home.j)]), live = [home], links = [], linked = new Set();
  const link = (a, b) => { const k = Math.min(id(a.i, a.j), id(b.i, b.j)) + ':' + Math.max(id(a.i, a.j), id(b.i, b.j)); if (linked.has(k)) return; linked.add(k); links.push([a, b]); };
  while (live.length) {
    const cur = live[live.length - 1], o = r.shuffle(DIRS.slice()).map(([dx, dy]) => ({ i: cur.i + dx, j: cur.j + dy })).filter(n => n.i >= 0 && n.j >= 0 && n.i < COLS && n.j < ROWS && !seen.has(id(n.i, n.j)));
    if (!o.length) { live.pop(); continue; }
    seen.add(id(o[0].i, o[0].j)); link(cur, o[0]); live.push(o[0]);
  }
  for (let k = 0; k < 2; k++) { const a = { i: r.int(0, COLS - 1), j: r.int(0, ROWS - 1) }, [dx, dy] = r.pick(DIRS), b = { i: a.i + dx, j: a.j + dy }; if (b.i >= 0 && b.j >= 0 && b.i < COLS && b.j < ROWS) link(a, b); }
  for (const [a, b] of links) { const p = mid(a.i, a.j), q = mid(b.i, b.j); for (let x = Math.min(p.x, q.x); x <= Math.max(p.x, q.x); x++) for (let y = Math.min(p.y, q.y); y <= Math.max(p.y, q.y); y++) t[y][x] = ','; }
  const hm = mid(home.i, home.j), gate = { x: hm.x, y: H - 1 }, start = { x: hm.x, y: H - 2 };
  for (let y = hm.y; y < H - 1; y++) t[y][hm.x] = ','; t[gate.y][gate.x] = 'G';
  const gladeOf = (x, y) => glades.find(G => x >= G.x0 && x <= G.x1 && y >= G.y0 && y <= G.y1);
  if (!plain) {
    // a pond in one glade away from the gate, and a few lone trees
    const ponds = r.shuffle(glades.filter(G => G.j < ROWS - 1)); let made = false;
    for (const G of ponds) {
      const spots = []; for (let y = G.y0; y < G.y1; y++) for (let x = G.x0; x < G.x1; x++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => t[y + dy][x + dx] === '.')) spots.push({ x, y });
      if (!spots.length) continue; const s = r.pick(spots), wide = r.chance(0.5) && s.x + 2 <= G.x1 && t[s.y][s.x + 2] === '.' && t[s.y + 1][s.x + 2] === '.';
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < (wide ? 3 : 2); dx++) t[s.y + dy][s.x + dx] = '~'; G.used += 2; made = true; break;
    }
    if (!made) return null;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (t[y][x] === '.' && r.chance(0.05)) t[y][x] = 'T';
  }
  // beds: rows of two or three patches of soil side by side, each row in a glade of its own where there is room
  const soils = [];
  for (const n of GROUNDS.BEDS) {
    const runs = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x + n < W; x++) {
      let ok = true; for (let k = 0; k < n && ok; k++) ok = t[y][x + k] === '.' && DIRS.every(([dx, dy]) => t[y + dy][x + k + dx] !== 's');
      if (ok) runs.push({ x, y, G: gladeOf(x, y) });
    }
    if (!runs.length) return null;
    r.shuffle(runs); runs.sort((a, b) => (a.G ? a.G.used : 9) - (b.G ? b.G.used : 9)); const s = runs[0]; if (s.G) s.G.used += 1;
    for (let k = 0; k < n; k++) { t[s.y][s.x + k] = 's'; soils.push({ x: s.x + k, y: s.y }); }
  }
  const g = { W, H, rows: t.map(row => row.join('')), start, gate, soils, plain: !!plain };
  return groundsProblem(g) ? null : g;
}
/* ===== Little games (4.3.3): short games a little asks to play in the nest. Their rules live here, without the DOM,
   so test/littlegames.test.js can play thousands of them. ===== */
/* Berry Swap: a 7 by 7 bed of the six berries (ELS order, 0 to 5) and starfruit (6). Swap two side by side to line up
   three or more of one berry. Four or more in a line leave a starfruit, which clears its row and its column when it is
   swapped. The berries of the little's own kind go in its basket. */
const SWAP = { n: 7, swaps: 20, goal: 15, star: 6 };
function swapRuns(g, n) {
  const runs = [], line = (at) => { let k = 0; while (k < n) { const v = g[at(k)]; let e = k + 1; while (e < n && g[at(e)] === v) e++; if (v >= 0 && v < SWAP.star && e - k >= 3) { const run = []; for (let q = k; q < e; q++) run.push(at(q)); runs.push(run); } k = e; } };
  for (let y = 0; y < n; y++) line(x => y * n + x);
  for (let x = 0; x < n; x++) line(y => y * n + x);
  return runs;
}
const swapNext = (a, b, n) => a !== b && (Math.abs(a - b) === n || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n)));
/* Would swapping a and b do anything? A starfruit always does. */
function swapCan(g, n, a, b) {
  if (!swapNext(a, b, n)) return false; if (g[a] === SWAP.star || g[b] === SWAP.star) return true;
  const h = g.slice(); h[a] = g[b]; h[b] = g[a]; return swapRuns(h, n).some(r => r.includes(a) || r.includes(b));
}
function swapMoves(g, n) { const m = []; for (let i = 0; i < n * n; i++) { if (i % n < n - 1 && swapCan(g, n, i, i + 1)) m.push([i, i + 1]); if (i + n < n * n && swapCan(g, n, i, i + n)) m.push([i, i + n]); } return m; }
/* A fresh bed: no line of three already made, and at least one swap that makes one. */
function swapFill(r, n) {
  for (;;) {
    const g = [];
    for (let i = 0; i < n * n; i++) { const x = i % n, ok = [0, 1, 2, 3, 4, 5].filter(v => !(x >= 2 && g[i - 1] === v && g[i - 2] === v) && !(i >= 2 * n && g[i - n] === v && g[i - 2 * n] === v)); g.push(r.pick(ok)); }
    if (swapMoves(g, n).length) return g;
  }
}
/* Mix the bed up when no swap is left, keeping its berries: no line made, and a swap to be had. */
function swapShuffle(g, n, r) {
  for (let t = 0; t < 60; t++) { const h = r.shuffle(g.slice()); if (!swapRuns(h, n).length && swapMoves(h, n).length) return h; }
  return swapFill(r, n);
}
/* One step of clearing: what goes, what starfruit is left, how far everything falls, and the new berries from above.
   `at` is a swapped tile (a new starfruit is left there when it is in a long line); `blast` is starfruit set off by a
   swap. Returns null when nothing clears. Changes g in place. */
function swapStep(g, n, r, at, blast) {
  const runs = blast && blast.length ? [] : swapRuns(g, n), clear = new Set(), made = [], counts = {}; at = at || [];
  for (const run of runs) { run.forEach(i => clear.add(i)); if (run.length >= 4) { const k = at.find(i => run.includes(i)); const m = k === undefined ? run[run.length >> 1] : k; if (!made.includes(m)) made.push(m); } }
  const fired = new Set(), fire = i => { if (fired.has(i)) return; fired.add(i); const y = Math.floor(i / n), x = i % n; for (let k = 0; k < n; k++) { clear.add(y * n + k); clear.add(k * n + x); } };
  (blast || []).forEach(fire);
  for (let more = true; more;) { more = false; for (const i of clear) if (g[i] === SWAP.star && !fired.has(i)) { fire(i); more = true; } }
  made.forEach(i => clear.delete(i));
  if (!clear.size && !made.length) return null;
  for (const i of clear) if (g[i] < SWAP.star) counts[g[i]] = (counts[g[i]] || 0) + 1;
  made.forEach(i => { g[i] = SWAP.star; });
  const fall = new Array(n * n).fill(0);
  for (let x = 0; x < n; x++) {
    const keep = []; for (let y = n - 1; y >= 0; y--) { const i = y * n + x; if (!clear.has(i)) keep.push({ v: g[i], y }); }
    let y = n - 1; for (const k of keep) { g[y * n + x] = k.v; fall[y * n + x] = y - k.y; y--; }
    const gap = y + 1; for (; y >= 0; y--) { g[y * n + x] = r.int(0, 5); fall[y * n + x] = gap; }
  }
  return { clear: [...clear], made, counts, fall };
}
/* A whole swap, played out to the end, as the game and the test both play it. Returns the steps and the counts. */
function swapPlay(g, n, r, a, b) {
  if (!swapCan(g, n, a, b)) return null;
  const blast = [a, b].filter(i => g[i] === SWAP.star); [g[a], g[b]] = [g[b], g[a]];
  const steps = [], counts = {}; let st = swapStep(g, n, r, [a, b], blast.map(i => i === a ? b : a));
  while (st) { steps.push(st); for (const k in st.counts) counts[k] = (counts[k] || 0) + st.counts[k]; st = swapStep(g, n, r, [], null); }
  let shuffled = false; if (!swapMoves(g, n).length) { const h = swapShuffle(g, n, r); h.forEach((v, i) => { g[i] = v; }); shuffled = true; }
  return { steps, counts, shuffled };
}
/* Stardust for a game a little asked for: 5 to 15 by how near the goal it came. */
const gamePay = (score, goal) => 5 + Math.min(10, Math.floor(10 * score / goal));

/* Pebble Pile: pebbles fall into a burrow 7 wide and 12 deep, three at a time, in a line or a bend. A row filled from
   side to side sings and goes, and the rows above drop. Now and then a pebble glows: a row with one in it counts twice.
   When the next three cannot come in, the little stamps the pile down: the top rows go, and play goes on. */
const PILE = { cols: 7, rows: 12, secs: 90, goal: 10, stamp: 5, glow: 0.14 };
/* The cells of a piece, as [x, y] from its corner: a line of three, or a bend, turned a quarter at a time. */
const PILE_SHAPES = {
  line: [[[0, 0], [1, 0], [2, 0]], [[1, -1], [1, 0], [1, 1]]],
  bend: [[[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[1, 0], [0, 1], [1, 1]]]
};
const pileCells = p => PILE_SHAPES[p.k][p.rot % PILE_SHAPES[p.k].length].map(([dx, dy]) => [p.x + dx, p.y + dy]);
/* Pieces come from a bag of two lines and four bends, shuffled, so neither kind stays away for long. Each pebble has a
   colour (1 to 6, an element's), and about one piece in seven has a glowing pebble. */
function pileBag(seed) {
  const r = RNG(seed); let bag = [];
  return () => {
    if (!bag.length) bag = r.shuffle(['line', 'line', 'bend', 'bend', 'bend', 'bend']);
    const k = bag.pop(), hues = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], glow = r.chance(PILE.glow) ? r.int(0, 2) : -1;
    return { k, rot: 0, x: 2, y: 0, hues, glow };
  };
}
/* The well: cols × rows, 0 for empty, else the colour, plus 10 when it glows. */
const pileWell = () => new Array(PILE.cols * PILE.rows).fill(0);
function pileFits(w, p) { return pileCells(p).every(([x, y]) => x >= 0 && x < PILE.cols && y < PILE.rows && (y < 0 || !w[y * PILE.cols + x])); }
/* Turn a piece, nudging it sideways or up a row if it would bump something; null if it cannot turn at all. */
function pileTurn(w, p) {
  const n = Object.assign({}, p, { rot: (p.rot + 1) % PILE_SHAPES[p.k].length });
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) { const q = Object.assign({}, n, { x: n.x + dx, y: n.y + dy }); if (pileFits(w, q)) return q; }
  return null;
}
function pileDrop(w, p) { let q = p; for (;;) { const n = Object.assign({}, q, { y: q.y + 1 }); if (!pileFits(w, n)) return q; q = n; } }
/* Set a piece down where it is. Returns the rows that sang (top to bottom), and how many count, a glowing pebble making
   its row count twice. Pebbles above the top are lost over the rim. */
function pileLand(w, p) {
  const C = PILE.cols;
  pileCells(p).forEach(([x, y], i) => { if (y >= 0) w[y * C + x] = p.hues[i] + (p.glow === i ? 10 : 0); });
  const rows = []; let count = 0;
  for (let y = 0; y < PILE.rows; y++) { let full = true; for (let x = 0; x < C; x++) if (!w[y * C + x]) { full = false; break; } if (full) { rows.push(y); let g = false; for (let x = 0; x < C; x++) if (w[y * C + x] > 10) g = true; count += g ? 2 : 1; } }
  for (const y of rows) { w.splice(y * C, C); w.unshift(...new Array(C).fill(0)); }
  return { rows, count };
}
/* Where a new piece comes in, and whether it can. */
const pileSpawn = (w, p) => { const q = Object.assign({}, p, { x: 2, y: 0, rot: 0 }); return pileFits(w, q) ? q : null; };
/* The little stamps the pile down: the top rows go, so there is room again. Returns how many pebbles went. */
function pileStamp(w) { const C = PILE.cols, n = PILE.stamp * C; let gone = 0; for (let i = 0; i < n; i++) if (w[i]) { gone++; w[i] = 0; } return gone; }
/* How quickly pebbles fall, in seconds a row: a little quicker as the clock runs down. */
const pileStep = t => Math.max(0.42, 0.85 - t * 0.0048);

/* Bubble Pop: a pool 7 wide and 9 deep of bubbles in four colours (1 to 4). Tapping two or more of one colour that
   touch, across or up and down, pops them all. Bubbles float, so the ones below rise into the gap, and a column left
   empty closes up from the right. Six or more at once leave a pearl. It ends when no two touching bubbles match. */
const POP = { cols: 7, rows: 9, hues: 4, goal: 50, pearl: 6 };
function popGroup(g, k) {
  const C = POP.cols, v = g[k]; if (!v) return []; const seen = new Set([k]), out = [k];
  for (let i = 0; i < out.length; i++) { const p = out[i], x = p % C; for (const q of [p - C, p + C, x > 0 ? p - 1 : -1, x < C - 1 ? p + 1 : -1]) if (q >= 0 && q < g.length && !seen.has(q) && g[q] === v) { seen.add(q); out.push(q); } }
  return out;
}
/* Every group that can be popped, biggest first, each once. */
function popGroups(g) { const seen = new Set(), all = []; for (let k = 0; k < g.length; k++) if (g[k] && !seen.has(k)) { const grp = popGroup(g, k); grp.forEach(i => seen.add(i)); if (grp.length >= 2) all.push(grp); } return all.sort((a, b) => b.length - a.length); }
/* Pop a group: the bubbles below rise, and empty columns close up from the right. Returns where each bubble came from. */
function popApply(g, grp) {
  const C = POP.cols, R = POP.rows, from = g.map((_, i) => i); grp.forEach(i => { g[i] = 0; });
  const cols = [];
  for (let x = 0; x < C; x++) { const col = []; for (let y = 0; y < R; y++) if (g[y * C + x]) col.push({ v: g[y * C + x], k: y * C + x }); cols.push(col); }
  const kept = cols.filter(c => c.length); g.fill(0); from.fill(-1);
  kept.forEach((col, x) => col.forEach((b, y) => { g[y * C + x] = b.v; from[y * C + x] = b.k; }));
  return from;
}
/* A fresh pool, kept only if a player who always pops the biggest group can pop at least the goal. */
function genPop(seed) {
  const r = RNG(seed), n = POP.cols * POP.rows;
  for (let t = 0; t < 400; t++) {
    const g = []; for (let i = 0; i < n; i++) g.push(r.int(1, POP.hues));
    const h = g.slice(); let popped = 0; for (let grps = popGroups(h); grps.length; grps = popGroups(h)) { popped += grps[0].length; popApply(h, grps[0]); }
    if (popped >= POP.goal) return { g, best: popped, tries: t + 1 };
  }
  return null;
}

/* Lantern Link: a 6 by 7 frame of lanterns in five colours (1 to 5). Dragging through lanterns of one colour that touch,
   across, up and down or at the corners, and lifting lights the chain when it has three or more: they float off and new
   lanterns drop in from the top. A chain of five or more lights every lantern beside it too, of any colour. 12 chains. */
const LINK = { cols: 6, rows: 7, hues: 5, chains: 12, goal: 50, big: 5 };
const linkNext = (a, b) => { const C = LINK.cols, ax = a % C, ay = Math.floor(a / C), bx = b % C, by = Math.floor(b / C); return a !== b && Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1; };
/* Can the chain go on to lantern k? */
const linkCan = (g, chain, k) => k >= 0 && k < g.length && !chain.includes(k) && (!chain.length || (g[k] === g[chain[0]] && linkNext(chain[chain.length - 1], k)));
/* A chain of three somewhere, or null. */
function linkFind(g) {
  for (let a = 0; a < g.length; a++) for (let b = 0; b < g.length; b++) if (linkCan(g, [a], b)) for (let c = 0; c < g.length; c++) if (linkCan(g, [a, b], c)) return [a, b, c];
  return null;
}
/* Light a chain: what goes (the chain, and for a long one every lantern beside it), how far the rest drop, and the new
   ones from above. Returns the lanterns lit and the fall, and shuffles when no chain of three is left. */
function linkLight(g, chain, r) {
  const C = LINK.cols, R = LINK.rows, lit = new Set(chain);
  if (chain.length >= LINK.big) for (const k of chain) for (let j = 0; j < g.length; j++) if (linkNext(k, j)) lit.add(j);
  const fall = new Array(g.length).fill(0);
  for (let x = 0; x < C; x++) {
    const keep = []; for (let y = R - 1; y >= 0; y--) if (!lit.has(y * C + x)) keep.push({ v: g[y * C + x], y });
    let y = R - 1; for (const k of keep) { g[y * C + x] = k.v; fall[y * C + x] = y - k.y; y--; }
    const gap = y + 1; for (; y >= 0; y--) { g[y * C + x] = r.int(1, LINK.hues); fall[y * C + x] = gap; }
  }
  let shuffled = false; if (!linkFind(g)) { shuffled = true; let t = 0; do { r.shuffle(g); } while (!linkFind(g) && ++t < 60); if (!linkFind(g)) linkFill(r).forEach((v, i) => { g[i] = v; }); }
  return { lit: [...lit], fall, shuffled };
}
function linkFill(r) { for (;;) { const g = []; for (let i = 0; i < LINK.cols * LINK.rows; i++) g.push(r.int(1, LINK.hues)); if (linkFind(g)) return g; } }

/* Ember Bounce: a spark bounces off a leaf to burn a bramble wall. The field is 1 wide and BOUNCE.h deep; the wall is
   cols × rows bricks from BOUNCE.top down. A brick is 0 gone, 1 bramble, 2 a bramble with a berry in it, 3 gloom fog,
   4 fog already hit once, 5 a bramble cage with a little in it. Burning a brick counts one; fog takes two hits. A
   cleared wall brings the next, a little quicker, and every bounce off the leaf quickens the spark a touch. After
   BOUNCE.help seconds without burning anything, the leaf sends the spark straight at the nearest bramble. Three
   sparks: a spark that falls past the leaf is gone. */
const BOUNCE = { cols: 7, rows: 5, h: 1.5, top: 0.12, bh: 0.065, py: 1.34, pw: 0.12, r: 0.02, speed: 0.95, faster: 1.08, quicken: 1.012, most: 1.7, sparks: 3, goal: 40, steep: 0.38, help: 8 };
/* Wall n (0 for the first): mirrored left and right, a few gaps, more fog as the walls go on, and one caged little. */
function bounceWall(seed, n) {
  const r = RNG(seed * 31 + n * 977 + 5), C = BOUNCE.cols, R = BOUNCE.rows, g = new Array(C * R).fill(0), fog = Math.min(0.3, 0.1 + n * 0.04);
  for (let y = 0; y < R; y++) for (let x = 0; x <= (C >> 1); x++) {
    const v = r.chance(y === R - 1 ? 0.35 : 0.1) ? 0 : r.chance(fog) ? 3 : r.chance(0.12) ? 2 : 1; g[y * C + x] = v; g[y * C + C - 1 - x] = v;
  }
  g[r.int(0, 2) * C + (C >> 1)] = 5;
  return g;
}
const bounceLeft = g => g.filter(v => v).length;
/* A fresh game: wall 0, the spark held on the leaf. */
function bounceNew(seed) { const B = BOUNCE; return { seed, n: 0, g: bounceWall(seed, 0), sp: B.speed, idle: 0, x: 0.5, y: B.py - B.r, vx: 0, vy: 0, px: 0.5, held: true, sparks: B.sparks, score: 0, freed: 0 }; }
/* Let the spark go from the leaf, leaning a little to one side. */
function bounceLaunch(s, lean) { const a = clamp(lean, -0.5, 0.5); s.held = false; s.vx = s.sp * Math.sin(a); s.vy = -s.sp * Math.cos(a); }
/* Keep the spark from skimming sideways for ever: its climb or fall is never less than a share of its speed. */
function bounceSteep(s) {
  const m = s.sp * BOUNCE.steep; if (Math.abs(s.vy) >= m) return; const sy = s.vy < 0 ? -1 : 1, sx = s.vx < 0 ? -1 : 1;
  s.vy = sy * m; s.vx = sx * Math.sqrt(Math.max(0, s.sp * s.sp - m * m));
}
/* The brick the spark's box at (x, y) overlaps, nearest its middle first, or -1. */
function bounceBrick(g, x, y) {
  const B = BOUNCE, C = B.cols, cw = 1 / C; let best = -1, bd = 9;
  for (const yy of [y - B.r, y + B.r]) for (const xx of [x - B.r, x + B.r]) {
    const j = Math.floor((yy - B.top) / B.bh), i = Math.floor(xx / cw); if (j < 0 || j >= B.rows || i < 0 || i >= C || !g[j * C + i]) continue;
    const d = Math.hypot((i + 0.5) * cw - x, B.top + (j + 0.5) * B.bh - y); if (d < bd) { bd = d; best = j * C + i; }
  }
  return best;
}
/* Burn brick k: what it was, and what it counts. */
function bounceBurn(s, k) {
  const v = s.g[k]; if (v === 3) { s.g[k] = 4; return { k, v, burnt: false }; }
  s.g[k] = 0; s.score++; s.idle = 0; if (v === 5) s.freed++; return { k, v, burnt: true };
}
/* The angle from upright that sends the spark from the leaf to the nearest brick, or null. */
function bounceAim(s) {
  const B = BOUNCE, C = B.cols; let best = null, bd = 9;
  s.g.forEach((v, k) => { if (!v) return; const x = (k % C + 0.5) / C, y = B.top + (Math.floor(k / C) + 0.5) * B.bh, d = Math.hypot(x - s.x, y - B.py); if (d < bd) { bd = d; best = Math.atan2(x - s.x, B.py - y); } });
  return best === null ? null : clamp(best, -1.2, 1.2);
}
/* Move the spark on by dt seconds, the leaf at s.px. Returns what happened: bricks hit, the leaf, a spark lost, a wall cleared. */
function bounceStep(s, dt) {
  const B = BOUNCE, ev = []; if (s.held) { s.x = s.px; s.y = B.py - B.r; return ev; } s.idle += dt;
  const n = Math.max(1, Math.ceil(s.sp * dt / (B.r * 0.5))), h = dt / n;
  for (let k = 0; k < n; k++) {
    let nx = s.x + s.vx * h; const hx = bounceBrick(s.g, nx, s.y);
    if (hx >= 0) { s.vx = -s.vx; ev.push(bounceBurn(s, hx)); nx = s.x; }
    if (nx < B.r) { nx = B.r; s.vx = Math.abs(s.vx); } else if (nx > 1 - B.r) { nx = 1 - B.r; s.vx = -Math.abs(s.vx); }
    s.x = nx;
    let ny = s.y + s.vy * h; const hy = bounceBrick(s.g, s.x, ny);
    if (hy >= 0) { s.vy = -s.vy; ev.push(bounceBurn(s, hy)); ny = s.y; }
    if (ny < B.r) { ny = B.r; s.vy = Math.abs(s.vy); }
    if (s.vy > 0 && ny + B.r >= B.py && s.y + B.r <= B.py + 0.02 && Math.abs(s.x - s.px) <= B.pw + B.r) {
      s.sp = Math.min(B.most, s.sp * B.quicken); let u = clamp((s.x - s.px) / B.pw, -1, 1) * 1.05, help = false;
      if (s.idle > B.help) { const t = bounceAim(s); if (t !== null) { u = t; help = true; } }
      s.vx = s.sp * Math.sin(u); s.vy = -s.sp * Math.cos(u); ny = B.py - B.r; ev.push({ paddle: true, help });
    }
    s.y = ny; bounceSteep(s);
    if (!bounceLeft(s.g)) { s.n++; s.g = bounceWall(s.seed, s.n); s.sp = Math.min(B.most, s.sp * B.faster); s.held = true; s.x = s.px; s.y = B.py - B.r; ev.push({ wall: s.n }); return ev; }
    if (s.y > B.h + B.r) { s.sparks--; s.held = s.sparks > 0; s.x = s.px; s.y = B.py - B.r; s.vx = s.vy = 0; ev.push({ lost: true, over: s.sparks <= 0 }); return ev; }
  }
  return ev;
}

/* Kite Tail: a kite flies over a sky 9 wide and 12 deep, a cell at a time, its tail behind it. Catching a ribbon makes
   the tail one longer; three caught of one colour running together are a gust, worth two more. The sky wraps round at
   its edges. A storm cloud comes with every fifth ribbon, never near the kite. Flying into the tail or a cloud brings
   the kite down, and the game is over. It flies a little quicker with every ribbon. */
const KITE = { cols: 9, rows: 12, len: 3, step: 0.4, quick: 0.006, fastest: 0.22, goal: 20, cloudEvery: 5, clouds: 4, gust: 2 };
const kiteKey = (x, y) => y * KITE.cols + x;
function kiteNew(seed) {
  const K = KITE, x = K.cols >> 1, body = []; for (let i = 0; i < K.len; i++) body.push([x, K.rows - 3 + i]);
  const s = { r: RNG(seed), body, cols: body.map((_, i) => i ? ELS[i % ELS.length] : null), dir: [0, -1], turns: [], clouds: [], ribbon: null, run: 0, last: null, caught: 0, gusts: 0, score: 0, over: null };
  kiteRibbon(s); return s;
}
const kiteStepSecs = s => Math.max(KITE.fastest, KITE.step - s.caught * KITE.quick);
/* Cells the kite and its tail fill, and the clouds. */
function kiteTaken(s) { const t = new Set(); for (const [x, y] of s.body) t.add(kiteKey(x, y)); for (const [x, y] of s.clouds) t.add(kiteKey(x, y)); return t; }
/* How far apart two cells are, the short way round the wrapping sky. */
function kiteDist(a, b) { const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); return Math.max(Math.min(dx, KITE.cols - dx), Math.min(dy, KITE.rows - dy)); }
/* A new ribbon on a free cell at least two from the kite. */
function kiteRibbon(s) {
  const t = kiteTaken(s), free = []; for (let y = 0; y < KITE.rows; y++) for (let x = 0; x < KITE.cols; x++) if (!t.has(kiteKey(x, y)) && kiteDist([x, y], s.body[0]) >= 2) free.push([x, y]);
  const at = free.length ? s.r.pick(free) : null; s.ribbon = at ? { x: at[0], y: at[1], c: s.r.pick(ELS) } : null;
}
/* A storm cloud on a free cell at least four from the kite, not on the ribbon, and not in the line the kite is flying. */
function kiteCloud(s) {
  const t = kiteTaken(s), h = s.body[0], free = [];
  for (let y = 0; y < KITE.rows; y++) for (let x = 0; x < KITE.cols; x++) {
    if (t.has(kiteKey(x, y)) || kiteDist([x, y], h) < 4 || (s.ribbon && s.ribbon.x === x && s.ribbon.y === y)) continue;
    if ((s.dir[0] && y === h[1]) || (s.dir[1] && x === h[0])) continue; free.push([x, y]);
  }
  if (free.length) s.clouds.push(s.r.pick(free));
}
/* Ask to turn: no turning straight back, and at most two turns wait for their step. */
function kiteTurn(s, d) { const last = s.turns.length ? s.turns[s.turns.length - 1] : s.dir; if ((d[0] === -last[0] && d[1] === -last[1]) || (d[0] === last[0] && d[1] === last[1]) || s.turns.length >= 2) return false; s.turns.push(d); return true; }
/* One step. Returns { caught, gust, crash } where crash is 'tail' or 'cloud'. */
function kiteStep(s) {
  if (s.over) return { crash: s.over }; if (s.turns.length) s.dir = s.turns.shift();
  const K = KITE, h = s.body[0], nx = (h[0] + s.dir[0] + K.cols) % K.cols, ny = (h[1] + s.dir[1] + K.rows) % K.rows, rb = s.ribbon, eat = rb && rb.x === nx && rb.y === ny;
  const tail = s.body[s.body.length - 1];
  if (s.clouds.some(([x, y]) => x === nx && y === ny)) { s.over = 'cloud'; return { crash: 'cloud' }; }
  if (s.body.some(([x, y], i) => x === nx && y === ny && (eat || i < s.body.length - 1 || tail[0] !== nx || tail[1] !== ny))) { s.over = 'tail'; return { crash: 'tail' }; }
  s.body.unshift([nx, ny]); const out = { caught: false, gust: false };
  if (eat) {
    s.cols.splice(1, 0, rb.c); s.caught++; s.score++; out.caught = rb.c;
    s.run = rb.c === s.last ? s.run + 1 : 1; s.last = rb.c; if (s.run === 3) { s.gusts++; s.score += K.gust; out.gust = true; s.run = 0; s.last = null; }
    if (s.caught % K.cloudEvery === 0 && s.clouds.length < K.clouds) kiteCloud(s);
    kiteRibbon(s);
  } else s.body.pop();
  return out;
}

/* Peekaboo: littles hide in pairs under leaves. Turn two: a pair stays found, two that differ cost a miss and hide
   again. Round one is 4 by 3 leaves, round two 4 by 4, then 5 by 4 from then on. One face in each round is cheeky: the
   first time one of its leaves hides again after a miss, it swaps places with another hidden leaf, and the player sees
   the two leaves change places. Another is shy, and now and then peeks out (drawn only). Ten misses at most; clearing a
   round gives five back, one fewer each round after, never fewer than two. The game ends when the misses run out. */
const PEEK = { rounds: [[4, 3], [4, 4], [5, 4]], misses: 10, back: 5, goal: 14 };
const peekSize = n => PEEK.rounds[Math.min(n, PEEK.rounds.length - 1)];
function peekDeal(s) {
  const [C, R] = peekSize(s.round), pairs = C * R / 2, faces = []; for (let f = 0; f < pairs; f++) faces.push(f, f);
  s.r.shuffle(faces); s.cards = faces.map(f => ({ f, up: false, done: false })); s.cols = C; s.rows = R; s.pairs = pairs;
  const ids = s.r.shuffle([...Array(pairs).keys()]); s.cheeky = ids[0]; s.shy = ids[1]; s.swapped = false; s.open = [];
}
function peekNew(seed) { const s = { r: RNG(seed), round: 0, misses: PEEK.misses, found: 0, over: false }; peekDeal(s); return s; }
/* Turn leaf i. Returns null when it cannot be turned, else { pair, miss } once two are up, or {} for the first. */
function peekFlip(s, i) {
  const c = s.cards[i]; if (s.over || !c || c.up || c.done || s.open.length >= 2) return null;
  c.up = true; s.open.push(i); if (s.open.length < 2) return {};
  const [a, b] = s.open.map(k => s.cards[k]);
  if (a.f === b.f) { a.done = b.done = true; a.up = b.up = false; s.open = []; s.found++; const cleared = s.cards.every(q => q.done); return { pair: a.f, cleared }; }
  s.misses--; if (s.misses <= 0) s.over = true; return { miss: true, over: s.over };
}
/* Hide the two turned after a miss. A cheeky leaf hiding for the first time swaps with another hidden leaf: returns
   [from, to] when it does. */
function peekHide(s) {
  const open = s.open; s.open = []; let swap = null;
  for (const k of open) s.cards[k].up = false;
  const ch = open.find(k => s.cards[k].f === s.cheeky);
  if (ch !== undefined && !s.swapped) {
    const others = s.cards.map((q, k) => k).filter(k => k !== ch && !s.cards[k].done && !open.includes(k));
    if (others.length) { const to = s.r.pick(others); [s.cards[ch], s.cards[to]] = [s.cards[to], s.cards[ch]]; s.swapped = true; swap = [ch, to]; }
  }
  return swap;
}
/* Every leaf found: the next round, with misses given back. */
function peekNext(s) { s.misses = Math.min(PEEK.misses, s.misses + Math.max(2, PEEK.back - s.round)); s.round++; peekDeal(s); }

/* Seed to Starfruit: a 4 by 4 bed. A swipe slides everything one way as far as it goes; two of one stage that meet
   grow into the next (seed, sprout, bud, flower, berry, starfruit: 1 to 6), each only once a swipe. Growing stage k
   scores 2^k. Two starfruits that meet burst into stardust: 128, and the bed is left empty. After a swipe that moved
   anything, a seed (or now and then a sprout) comes up in an empty bed. Every 20th swipe a gloom weed takes an empty
   bed (two at most); it is a wall to everything, and goes after two things grow beside it. The game ends when no swipe
   would move anything. */
const MERGE = { n: 4, star: 6, goal: 600, weedEvery: 20, weeds: 2, weedHits: 2, sprout: 0.1, burst: 128, WEED: -1 };
const MERGE_DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function mergeNew(seed) { const s = { r: RNG(seed), g: new Array(MERGE.n * MERGE.n).fill(0), hits: {}, score: 0, moves: 0, best: 0, bursts: 0, over: false }; mergeSeed(s); mergeSeed(s); return s; }
/* A seed in an empty bed; returns where, or -1. */
function mergeSeed(s) { const e = []; s.g.forEach((v, k) => { if (!v) e.push(k); }); if (!e.length) return -1; const k = s.r.pick(e); s.g[k] = s.r.chance(MERGE.sprout) ? 2 : 1; return k; }
/* Slide the bed one way. Returns the new bed, what grew (where, and to what), the points, where each tile went, and
   whether anything moved. Weeds stay put and split a line in two. */
function mergeSlide(g, dir) {
  const N = MERGE.n, [dx, dy] = MERGE_DIRS[dir], out = g.slice(), grew = [], from = {}; let pts = 0, moved = false;
  for (let line = 0; line < N; line++) {
    // the cells of this line, from the far end the tiles slide towards
    const cells = []; for (let t = 0; t < N; t++) { const p = dx > 0 || dy > 0 ? N - 1 - t : t; cells.push(dx ? line * N + p : p * N + line); }
    let seg = [];
    const flush = () => {
      const tiles = seg.filter(k => g[k] > 0).map(k => ({ v: g[k], k })); let w = 0;
      for (let i = 0; i < tiles.length; i++) {
        const at = seg[w], a = tiles[i], b = tiles[i + 1];
        if (b && b.v === a.v) {
          i++; if (a.v === MERGE.star) { out[at] = 0; pts += MERGE.burst; grew.push({ k: at, v: 0, burst: true }); from[a.k] = at; from[b.k] = at; moved = true; continue; }
          out[at] = a.v + 1; pts += 2 ** (a.v + 1); grew.push({ k: at, v: a.v + 1 }); from[a.k] = at; from[b.k] = at; moved = true; w++;
        } else { out[at] = a.v; from[a.k] = at; if (a.k !== at) moved = true; w++; }
      }
      for (; w < seg.length; w++) out[seg[w]] = 0;
      seg = [];
    };
    for (const k of cells) { if (g[k] === MERGE.WEED) { flush(); continue; } seg.push(k); }
    flush();
  }
  // a burst can leave a gap before tiles that came after it: those still count as having moved
  return { g: out, grew, pts, from, moved };
}
const mergeCan = (g) => Object.keys(MERGE_DIRS).some(d => mergeSlide(g, d).moved);
/* One swipe. Returns null when nothing would move, else what grew, the points, where tiles went, the new seed, and any
   weed that came or went. */
function mergeMove(s, dir) {
  if (s.over) return null; const res = mergeSlide(s.g, dir); if (!res.moved) return null;
  s.g = res.g; s.score += res.pts; s.moves++; const N = MERGE.n, gone = [];
  for (const e of res.grew) { if (e.burst) s.bursts++; else s.best = Math.max(s.best, e.v); const x = e.k % N, y = (e.k - x) / N;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const q = ny * N + nx; if (s.g[q] !== MERGE.WEED) continue; s.hits[q] = (s.hits[q] || 0) + 1; if (s.hits[q] >= MERGE.weedHits && !gone.includes(q)) gone.push(q); } }
  for (const q of gone) { s.g[q] = 0; delete s.hits[q]; }
  const seed = mergeSeed(s); let weed = -1;
  if (s.moves % MERGE.weedEvery === 0 && s.g.filter(v => v === MERGE.WEED).length < MERGE.weeds) {
    const e = []; s.g.forEach((v, k) => { if (!v) e.push(k); });
    const ok = e.filter(k => { const h = s.g.slice(); h[k] = MERGE.WEED; return mergeCan(h); });
    if (ok.length) { weed = s.r.pick(ok); s.g[weed] = MERGE.WEED; s.hits[weed] = 0; }
  }
  if (!mergeCan(s.g)) s.over = true;
  return { grew: res.grew, pts: res.pts, from: res.from, seed, weed, gone, over: s.over };
}

/* Gloom Peek: nine burrows in three rows. Sleepy glooms pop up, one after another and quicker as the minute goes on,
   and duck back if nobody taps them; now and then a little pops up instead. A tap calms a gloom. Booping a little takes
   two seconds off the clock. Five glooms slipping back down ends the game early; otherwise it lasts a minute. The plan
   of who pops up where and when is made from the seed: never two in one burrow at once, never more than three up. */
const WHACK = { holes: 9, secs: 60, slips: 5, goal: 45, boop: 2, most: 3, little: 0.18 };
function whackPlan(seed) {
  const r = RNG(seed), W = WHACK, pops = []; let t = 0.6;
  while (t < W.secs) {
    const u = t / W.secs, up = 1.6 - 0.6 * u, busy = new Set(pops.filter(p => p.t + p.up + 0.25 > t).map(p => p.h)), live = pops.filter(p => p.t + p.up > t).length;
    if (live < W.most) { const free = [...Array(W.holes).keys()].filter(h => !busy.has(h)); if (free.length) pops.push({ t, h: r.pick(free), who: r.chance(W.little) ? 'little' : 'gloom', up: up * (0.85 + r.f() * 0.3) }); }
    t += (0.85 - 0.4 * u) * (0.75 + r.f() * 0.5);
  }
  return pops;
}

/* Pebble Putt: mini golf over six holes. A hole is a course of tiles 8 wide and 12 deep: '#' hedge, '.' lawn, '~' pond,
   with a tee and a burrow to putt into, and now and then a little standing on the lawn as a bumper. The pebble rolls,
   slows on the grass and bounces off hedges and littles. Rolling into the pond puts it back where the shot began, a
   stroke more. It drops into the burrow when it rolls over it slowly enough. Each hole's par is the fewest shots a
   searching player needs, plus one. A hole is picked up at par + 3 strokes; two picked up end the round early. A hole
   scores par + 3 less the strokes taken (a hole in one 5), never below 0. */
const PUTT = { cols: 8, rows: 12, holes: 6, r: 0.18, cup: 0.3, sink: 6, drag: 2.4, most: 10, bounce: 0.7, bump: 0.42, over: 3, pickups: 2, goal: 15, dt: 1 / 120 };
const puttAt = (h, x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= PUTT.cols || j >= PUTT.rows ? '#' : h.t[j * PUTT.cols + i]; };
/* Carve a course: a straight, a bend or a dogleg of lawn two or three tiles wide, from the tee near the bottom to the
   burrow near the top; maybe a pond tile beside the way, maybe a little or two as bumpers. */
function puttCarve(r) {
  const C = PUTT.cols, R = PUTT.rows, t = new Array(C * R).fill('#'), lawn = (x0, y0, x1, y1) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (x > 0 && y > 0 && x < C - 1 && y < R - 1) t[y * C + x] = '.'; };
  const w = r.int(1, 2), shape = r.pick(['straight', 'bend', 'bend', 'dogleg', 'dogleg']), side = r.chance(0.5);
  let tee, cup;
  if (shape === 'straight') { const x = r.int(2, C - 3 - w); lawn(x, 1, x + w, R - 2); tee = [x + w / 2 + 0.5, R - 2.5]; cup = [x + w / 2 + 0.5, 1.5 + r.int(0, 1)]; }
  else if (shape === 'bend') { const x = side ? 1 : C - 2 - w, y = r.int(1, 3), x2 = side ? C - 2 : 1; lawn(x, y, x + w, R - 2); lawn(x, y, x2, y + w); tee = [x + w / 2 + 0.5, R - 2.5]; cup = [x2 + 0.5 + (side ? -0.5 : 0.5), y + w / 2 + 0.5]; }
  else { const xa = side ? 1 : C - 2 - w, xb = side ? C - 2 - w : 1, ym = r.int(5, 7); lawn(xa, ym, xa + w, R - 2); lawn(xa, ym, xb + w, ym + w); lawn(xb, 1, xb + w, ym + w); tee = [xa + w / 2 + 0.5, R - 2.5]; cup = [xb + w / 2 + 0.5, 1.5 + r.int(0, 1)]; }
  const h = { t, tee, cup, bumps: [] }, open = []; t.forEach((v, k) => { if (v === '.') open.push(k); });
  const far = (k, p, d) => Math.hypot(k % C + 0.5 - p[0], Math.floor(k / C) + 0.5 - p[1]) > d;
  if (w === 2 && r.chance(0.5)) { const ok = open.filter(k => far(k, tee, 2.5) && far(k, cup, 2.5)); if (ok.length) t[r.pick(ok)] = '~'; }
  for (let n = r.int(0, 2); n > 0; n--) { const ok = open.filter(k => t[k] === '.' && far(k, tee, 2) && far(k, cup, 1.6) && h.bumps.every(b => far(k, [b.x, b.y], 2))); if (ok.length) { const k = r.pick(ok); h.bumps.push({ x: k % C + 0.5, y: Math.floor(k / C) + 0.5 }); } }
  return h;
}
/* One step of a rolling pebble, s: { x, y, vx, vy }. Returns 'cup', 'pond' or 'rest' when the shot is over, else null. */
function puttStep(h, s) {
  const P = PUTT, sp = Math.hypot(s.vx, s.vy); if (sp < 0.05) { s.vx = s.vy = 0; return 'rest'; }
  const k = Math.max(0, sp - P.drag * P.dt) / sp; s.vx *= k; s.vy *= k;
  let nx = s.x + s.vx * P.dt; if (puttAt(h, nx + Math.sign(s.vx) * P.r, s.y) === '#') { s.vx = -s.vx * P.bounce; nx = s.x; } s.x = nx;
  let ny = s.y + s.vy * P.dt; if (puttAt(h, s.x, ny + Math.sign(s.vy) * P.r) === '#') { s.vy = -s.vy * P.bounce; ny = s.y; } s.y = ny;
  for (const b of h.bumps) { const dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy), m = P.bump + P.r; if (d < m && d > 1e-6) { const ux = dx / d, uy = dy / d, dot = s.vx * ux + s.vy * uy; if (dot < 0) { s.vx -= 2 * dot * ux; s.vy -= 2 * dot * uy; s.vx *= 0.9; s.vy *= 0.9; s.hit = b; } s.x = b.x + ux * m; s.y = b.y + uy * m; } }
  if (Math.hypot(s.x - h.cup[0], s.y - h.cup[1]) < P.cup && Math.hypot(s.vx, s.vy) < P.sink) return 'cup';
  if (puttAt(h, s.x, s.y) === '~') return 'pond';
  return null;
}
/* Roll one shot to rest: 'cup', 'pond' or 'rest'. */
function puttRoll(h, s, max) { for (let n = 0; n < (max || 2400); n++) { const e = puttStep(h, s); if (e) return e; } s.vx = s.vy = 0; return 'rest'; }
/* Steps from each lawn tile to the burrow's, walking round hedges and ponds: how far a ball is from home. */
function puttFar(h) {
  const C = PUTT.cols, d = new Array(C * PUTT.rows).fill(99), q = [Math.floor(h.cup[1]) * C + Math.floor(h.cup[0])]; d[q[0]] = 0;
  while (q.length) { const k = q.shift(), x = k % C; for (const n of [k - C, k + C, x ? k - 1 : -1, x < C - 1 ? k + 1 : -1]) if (n >= 0 && n < d.length && h.t[n] === '.' && d[n] > d[k] + 1) { d[n] = d[k] + 1; q.push(n); } }
  return (x, y) => { const k = Math.floor(y) * C + Math.floor(x); return k >= 0 && k < d.length ? d[k] + Math.hypot(x - h.cup[0], y - h.cup[1]) * 0.01 : 99; };
}
/* The shots a searching player tries: angles all round, and a few strengths. */
const puttShots = (na, np) => { const out = []; for (let a = 0; a < na; a++) for (let p = 1; p <= np; p++) out.push({ a: a / na * Math.PI * 2, p: p / np }); return out; };
/* Fewest shots to sink it, searching from the best few places each stroke; 0 when not found in four. */
function puttLeast(h) {
  const far = puttFar(h), shots = puttShots(36, 6); let front = [{ x: h.tee[0], y: h.tee[1] }];
  for (let n = 1; n <= 4; n++) {
    const next = [];
    for (const at of front) for (const sh of shots) { const s = { x: at.x, y: at.y, vx: Math.cos(sh.a) * sh.p * PUTT.most, vy: Math.sin(sh.a) * sh.p * PUTT.most }, e = puttRoll(h, s); if (e === 'cup') return n; if (e === 'rest') next.push({ x: s.x, y: s.y, f: far(s.x, s.y) }); }
    next.sort((a, b) => a.f - b.f); front = []; for (const p of next) if (front.length < 6 && front.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 0.6)) front.push(p);
  }
  return 0;
}
/* Hole n of the round from seed: carved until one can be sunk in four, with its par. */
function puttHole(seed, n) {
  const r = RNG(seed * 13 + n * 7919 + 1);
  for (let t = 0; t < 40; t++) { const h = puttCarve(r), least = puttLeast(h); if (least) { h.par = Math.min(5, least + 1); h.n = n; return h; } }
  const h = { t: new Array(PUTT.cols * PUTT.rows).fill('#'), tee: [4, 9.5], cup: [4, 2.5], bumps: [], par: 2, n };
  for (let y = 1; y < PUTT.rows - 1; y++) for (let x = 3; x <= 4; x++) h.t[y * PUTT.cols + x] = '.'; return h;
}
/* What a hole scores: par + 3 less the strokes, a hole in one 5, never below 0; picked up scores 0. */
const puttPoints = (par, strokes, up) => up ? 0 : strokes === 1 ? 5 : Math.max(0, par + PUTT.over - strokes);

/* Brook Hop: a little at a time crosses the brook to a burrow on the far bank. The bank is row 0 with four burrows,
   rows 1 to 3 and 5 to 6 are water, row 4 a bank of stepping stones in the middle, row 7 the near bank. On the water,
   logs and lily pads drift along their lane; a little must land on one, and rides it. Lily pads dip under for a moment
   every few seconds (a ripple warns first), but a pad with a frog on it never does. From the second crossing a gloom
   sits on one log, and landing on it is a splash. Drifting off the edge, landing in the water, or a pad dipping under
   is a splash: the little swims back to the near bank. Every little home brings the next; four home is a crossing, and
   the next drifts quicker. Three splashes end the game. */
const HOP = { cols: 9, rows: 8, homes: [1, 3, 5, 7], water: [1, 2, 3, 5, 6], splashes: 3, goal: 8, crossings: 2, track: 8, sink: 1.0, every: 4.2, warn: 0.6, faster: 1.25, reach: 0.4 };
function hopLanes(seed, n) {
  const r = RNG(seed * 7 + n * 101 + 3), H = HOP, lanes = {};
  H.water.forEach((row, i) => {
    const dir = i % 2 ? 1 : -1, logs = row === 1 || row === 3 || row === 6, speed = (0.3 + r.f() * 0.2) * Math.pow(H.faster, n), plats = [];
    /* The lane loops round a track at least as long as the brook plus HOP.track hidden past its ends, and just long
       enough that the gap where it joins up is an ordinary one. */
    let x = 0;
    while (x < H.cols + H.track) {
      /* Logs are 3 or 4 long; lily pads float in clumps of 2 or 3. A clump dips now and then only from the second
         crossing, and never with a frog on it. */
      const len = r.int(logs ? 3 : 2, logs ? 4 : 3), kind = logs ? 'log' : r.chance(0.3) ? 'frog' : n > 0 && r.chance(0.6) ? 'pad' : 'lily';
      plats.push({ x0: x, len, kind, ph: r.f() * H.every }); x += len + r.int(1, 2);
    }
    lanes[row] = { row, dir, speed, plats, L: x };
  });
  if (n > 0) { const lane = lanes[r.pick([1, 3, 6])]; lane.gloom = r.int(0, lane.plats.length - 1); }
  return lanes;
}
/* Where a platform's left end is at time t, along the visible stretch (it loops round a track a little longer). */
const hopLeft = (lane, p, t) => { const L = lane.L, v = ((p.x0 + lane.dir * lane.speed * t) % L + L) % L; return v - HOP.track / 2; };
/* Is a pad under water at time t, or about to be (warn: the ripple before)? */
const hopSunk = (p, t, warn) => { if (p.kind !== 'pad') return false; const ph = (t + p.ph) % HOP.every; return ph >= HOP.every - HOP.sink - (warn ? HOP.warn : 0); };
/* What a little landing at x in this lane at time t stands on: the platform (or null for water), and whether it is the
   gloom's spot. */
function hopUnder(lane, x, t, reach) {
  const e = reach || 0.1;
  for (let k = 0; k < lane.plats.length; k++) { const p = lane.plats[k], a = hopLeft(lane, p, t); if (x >= a - e && x <= a + p.len + e) { const gloom = lane.gloom === k && x < a + 1; return { p, k, a, gloom }; } }
  return null;
}
function hopNew(seed) { return { seed, cross: 0, lanes: hopLanes(seed, 0), t: 0, row: HOP.rows - 1, x: HOP.cols / 2, homes: HOP.homes.map(() => false), home: 0, splashes: 0, over: false }; }
function hopSplash(s, why) { s.splashes++; s.row = HOP.rows - 1; s.x = HOP.cols / 2; if (s.splashes >= HOP.splashes) s.over = true; return { splash: why, over: s.over }; }
/* Time goes on: a little riding a log or pad drifts with it, and drifting off the edge or a pad dipping under is a splash. */
function hopTick(s, dt) {
  if (s.over) return null; s.t += dt; const lane = s.lanes[s.row]; if (!lane) return null;
  /* The banks hold a rider back at the edge: it stays put while its log or pad slides on, and only goes in if
     nothing is left under it. */
  s.x = Math.min(HOP.cols - 0.5, Math.max(0.5, s.x + lane.dir * lane.speed * dt));
  const u = hopUnder(lane, s.x, s.t); if (!u) return hopSplash(s, 'water'); if (hopSunk(u.p, s.t)) return hopSplash(s, 'dip');
  return null;
}
/* A hop one cell up, down, left or right. Returns what came of it: blocked (nothing happens), a splash, home, or a landing. */
function hopMove(s, dx, dy) {
  if (s.over) return null; const H = HOP, row = s.row + dy; let x = s.x + dx;
  if (row > H.rows - 1 || x < 0.2 || x > H.cols - 0.2) return { blocked: true };
  if (row === 0) {
    let i = -1; H.homes.forEach((c, k) => { if (!s.homes[k] && Math.abs(x - (c + 0.5)) <= 1 && (i < 0 || Math.abs(x - (c + 0.5)) < Math.abs(x - (H.homes[i] + 0.5)))) i = k; }); if (i < 0) return { blocked: true };
    s.homes[i] = true; s.home++; s.row = H.rows - 1; s.x = H.cols / 2; const out = { home: i };
    if (s.homes.every(Boolean)) {
      s.cross++; out.crossed = s.cross;
      if (s.cross >= H.crossings) { s.over = true; s.won = true; out.won = true; } else { s.lanes = hopLanes(s.seed, s.cross); s.homes = H.homes.map(() => false); }
    }
    return out;
  }
  const lane = s.lanes[row];
  if (!lane) { x = Math.floor(x) + 0.5; s.row = row; s.x = Math.min(H.cols - 0.5, Math.max(0.5, x)); return { land: true }; }
  /* A hop that lands near a log or pad lands on it: within HOP.reach of its end is close enough, and the little
     steps onto it. */
  const u = hopUnder(lane, x, s.t, H.reach); s.row = row; s.x = u ? Math.min(u.a + u.p.len - 0.5, Math.max(u.a + 0.5, x)) : x;
  if (!u) return hopSplash(s, 'water'); if (u.gloom && s.x < u.a + 1) return hopSplash(s, 'gloom'); if (hopSunk(u.p, s.t)) return hopSplash(s, 'dip');
  return { land: true, on: u.p.kind };
}

/* ===== What the Wind Moved (4.3.3), a Zephyrmoth's second game: spot the five changes a gust made in the nest ===== */
/* A picture is 1 wide and WIND.tall high. Things sit on it by their middle; creatures stand on their feet. Each change
   has a spot, where a tap finds it. */
const WIND = { tall: 0.62, gusts: 3, secs: 60, more: 20, wrong: 3, changes: 5, goal: 10, gap: 0.17, hit: 0.1, things: 11, ground: 0.36,
  SKY: ['star', 'leaf', 'lantern'], LOW: ['berry', 'flower', 'shroom', 'egg', 'pebble', 'leaf'], COLOURS: 6, CHANGES: ['gone', 'new', 'colour', 'big', 'doze'] };
const windDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* The nest as it was: the Glimmerkin and up to three littles on the ground, and things about them, none too close. */
function windScene(seed, n, who) {
  const W = WIND, r = RNG(seed * 13 + n * 977 + 5), out = [], free = p => windFree(out, p);
  const m = Math.max(1, Math.min(4, who || 1));
  for (let i = 0; i < m; i++) out.push({ k: 'who', i, x: (i + 0.5) / m * 0.84 + 0.08 + (r.f() - 0.5) * 0.04, y: W.tall * (0.74 + r.f() * 0.1), s: i ? 0.12 : 0.16, mood: 'happy' });
  for (let tries = 0; out.length < m + W.things && tries < 800; tries++) {
    const sky = r.chance(0.3), k = r.pick(sky ? W.SKY : W.LOW), s = 0.07 + r.f() * 0.03;
    const p = { k, x: 0.07 + r.f() * 0.86, y: sky ? 0.06 + r.f() * (W.ground - 0.12) : W.ground + 0.04 + r.f() * (W.tall - W.ground - 0.09), s, c: r.int(0, W.COLOURS - 1) };
    if (free(p)) out.push(p);
  }
  return out;
}
/* Where a thing can be tapped: its middle, or a creature's body above its feet. */
const windSpot = o => o.k === 'who' ? { x: o.x, y: o.y - o.s * 0.45 } : { x: o.x, y: o.y };
/* How far a thing reaches round its spot, and whether p has room among the others. */
const windReach = o => o.k === 'who' ? o.s * 0.55 : o.s * 0.6;
const windFree = (list, p) => list.every(o => !o.gone && windDist(windSpot(o), windSpot(p)) >= windReach(o) + windReach(p) + 0.02 || o.gone);
/* The five changes, made on a copy: a thing gone, a thing blown in, a thing a new colour, a thing grown bigger, a
   creature dozing off. Every spot is WIND.gap from every other, and inside the picture. */
function windChanges(seed, n, scene) {
  const W = WIND, r = RNG(seed * 31 + n * 401 + 9), after = scene.map(o => ({ ...o })), spots = [], changes = [];
  const clear = p => p.x > 0.06 && p.x < 0.94 && p.y > 0.05 && p.y < W.tall - 0.04 && spots.every(q => windDist(p, q) >= W.gap);
  for (let tries = 0; changes.length < W.changes && tries < 2000; tries++) {
    const unused = W.CHANGES.filter(t => !changes.some(c => c.type === t)), type = r.pick(tries < 1500 && unused.length ? unused : W.CHANGES);
    const things = after.map((o, i) => i).filter(i => after[i].k !== 'who' && !after[i].gone && !after[i].changed);
    if (type === 'new') {
      const sky = r.chance(0.3), p = { k: r.pick(sky ? W.SKY : W.LOW), x: 0.08 + r.f() * 0.84, y: sky ? 0.06 + r.f() * (W.ground - 0.12) : W.ground + 0.04 + r.f() * (W.tall - W.ground - 0.09), s: 0.08 + r.f() * 0.02, c: r.int(0, W.COLOURS - 1), added: true, changed: true };
      if (!clear(p) || !windFree(after, p)) continue;
      after.push(p); spots.push(p); changes.push({ type, x: p.x, y: p.y }); continue;
    }
    if (type === 'doze') {
      const i = after.findIndex(o => o.k === 'who' && !o.changed); if (i < 0) continue; const o = after[i], p = windSpot(o); if (!clear(p)) continue;
      o.mood = 'sleep'; o.changed = true; spots.push(p); changes.push({ type, x: p.x, y: p.y, i }); continue;
    }
    if (!things.length) continue; const i = r.pick(things), o = after[i], p = windSpot(o); if (!clear(p)) continue;
    if (type === 'gone') o.gone = true;
    else if (type === 'colour') o.c = (o.c + r.int(2, W.COLOURS - 2)) % W.COLOURS;
    else { const big = { ...o, s: o.s * 1.6 }; if (!windFree(after.filter(q => q !== o), big)) continue; o.s = big.s; }
    o.changed = true; spots.push(p); changes.push({ type, x: p.x, y: p.y, i });
  }
  return { after: after.filter(o => !o.gone), changes };
}
/* Which change a tap at (x, y) on either picture finds: the nearest not yet found within WIND.hit, or -1. */
function windHit(changes, found, x, y) {
  let best = -1, bd = WIND.hit; changes.forEach((ch, i) => { if (found[i]) return; const d = Math.hypot(ch.x - x, ch.y - y); if (d <= bd) { bd = d; best = i; } });
  return best;
}
/* Was the tap on a change already found? Then it is neither right nor wrong. */
const windFound = (changes, found, x, y) => changes.some((ch, i) => found[i] && Math.hypot(ch.x - x, ch.y - y) <= WIND.hit);

if (typeof module !== 'undefined') module.exports = { GEN_PARTS, GEN_LEVERS, GEN_AVOID, genCircle, genCircles, CIRCLE_ONE, PRISM_MIN, PRISM_SHARE, prismBalance, WEATHER_RATE, WEATHERS, weatherFor, TWO_WAYS_RATE, TWO_WAYS_FAR, quickWay, MOVER_RATE, MOVER_WILD, moverBare, moversFor, LINK, linkNext, linkCan, linkFind, linkLight, linkFill, POP, popGroup, popGroups, popApply, genPop, PILE, PILE_SHAPES, pileCells, pileBag, pileWell, pileFits, pileTurn, pileDrop, pileLand, pileSpawn, pileStamp, pileStep, SWAP, swapRuns, swapNext, swapCan, swapMoves, swapFill, swapShuffle, swapStep, swapPlay, gamePay, ERRANDS, ERRAND_IDS, DEEP, FLOWERS, FLOWER_IDS, flowerId, crossOf, flowerNeed, isLily, isNightHour, nightFrom, GARDEN_SEASONS, QUARTERS, quarterSeed, FLOWER_STAGES, GROUNDS, HIDE_KINDS, HIDE_PRIZES, groundsWalk, groundsFlood, groundsOpen, groundsProblem, genGrounds, WANDER, WDIRS, WANDER_OPENS, wanderWalk, wanderCan, genWander, GLIDE, glideStep, genGlide, glideLine, glidePay, WEAVE, weaveStars, threadsCross, weaveCan, HIDE, genHide, fillParty, GARDEN_N, GARDEN_REACH, gardenReach, gardenOpen, gardenWays, genGarden, gardenPay, SECRET_RATE, VAULT_RATE, EGG_CHANCE, TOOL_PLENTY, VAULT_TOOLS, PUZZLES, PUZZLE_IDS, PUZZLE_RATE, TRIALS, TRIAL_IDS, TRIAL_RATE, TRIAL_TRIES, POTION_RGB, POTION_WARM, POTION_ALL, potionColour, potionRight, potionWarmth, potionMarks, potionPick, MIRROR_W, MIRROR_H, mirrorBeam, mirrorBoard, POOL_SIZES, poolsPour, poolsLeast, poolsPuzzle, SONG_PADS, SONG_ROUNDS, stepTune, BOULDER_W, BOULDER_H, boulderPush, boulderReach, boulderDone, boulderSolve, boulderBoard, RUNE_KINDS, RUNE_ALL, runeFits, runeLeft, runeLock, runeMarks, RELIC_IDS, RELIC_RATE, LOCKS, LOCK_TOOLS, LOCK_SAY, lockHolds, STARFALL, genStarfall, starfallPay, FORMS, formFor, formScores, PAIRS, canClear, fireFrom, RULES, songOrder, RNG, KINDS, OBST, GLOOMS, BIOMES, SIZES, ELS, genWorld, planSolve, flood, nearIn, pathFrom, passable, fightCost, scared, maxSparks, kindsOf, petLevel, littleLevel, makeName, DIRS };
if (typeof module !== 'undefined') Object.assign(module.exports, { BOUNCE, bounceWall, bounceLeft, bounceNew, bounceLaunch, bounceStep });
if (typeof module !== 'undefined') Object.assign(module.exports, { KITE, kiteNew, kiteStep, kiteTurn, kiteTaken, kiteDist, kiteStepSecs });
if (typeof module !== 'undefined') Object.assign(module.exports, { PEEK, peekSize, peekNew, peekFlip, peekHide, peekNext });
if (typeof module !== 'undefined') Object.assign(module.exports, { MERGE, MERGE_DIRS, mergeNew, mergeSlide, mergeMove, mergeCan });
if (typeof module !== 'undefined') Object.assign(module.exports, { WHACK, whackPlan });
if (typeof module !== 'undefined') Object.assign(module.exports, { PUTT, puttAt, puttStep, puttRoll, puttFar, puttShots, puttLeast, puttHole, puttPoints });
if (typeof module !== 'undefined') Object.assign(module.exports, { HOP, hopLanes, hopLeft, hopSunk, hopUnder, hopNew, hopTick, hopMove });
if (typeof module !== 'undefined') Object.assign(module.exports, { WIND, windDist, windScene, windSpot, windChanges, windHit, windFound });
if (typeof module !== 'undefined') Object.assign(module.exports, { SHAPES, SHAPE_IDS, SHAPE_RATE, rollShape, GREAT, GREAT_RATE, greatShape, rollGreat, CROSS_RATE, crossingsFor, bogHidden });
