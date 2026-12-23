// The rooms, the toys and what each wave brings. Cells: c 0..12 (left to right), r 0..9 (near to far).
export const KINDS = {
  nip:    { pts: 100, name: 'NIPPER', say: 'one hop' },
  runner: { pts: 150, step: 2, r: 0.8, name: 'SKITTER', say: 'two hops' },
  lid:    { pts: 250, name: 'POT LID', say: 'shield turns to where the last kill came from' },
  cannon: { pts: 300, r: 1.0, slow: true, name: 'GULPER', say: 'swallows your shot and spits it back at you' },
  kettle: { pts: 200, r: 0.95, name: 'KETTLE', say: 'blows up' },
  mason:  { pts: 300, name: 'BRICKIE', say: 'walls off your last shot' },
  mole:   { pts: 250, name: 'DIPPER', say: 'under the floor every other click' },
  kite:   { pts: 250, air: true, name: 'KITE', say: 'flies over everything, your bar too' },
  winder: { pts: 500, idle: true, r: 0.95, name: 'WINDER', say: 'winds them double, runs from your bar' },
  tank:   { pts: 600, hits: 3, r: 1.2, slow: true, crush: true, greed: 2, name: 'CRUSHER', say: 'three hits, takes two' },
};
const PRE = [[6, 6], [5, 7], [7, 7], [4, 6], [8, 6], [6, 8], [3, 7], [9, 7], [2, 5], [10, 5], [5, 5], [7, 5]];
const K = (x, y, r = 1.15) => ({ x, y, r, kick: true });
export const ROOMS = [
  { name: 'THE FLOOR', look: 0, nest: [6, 1], holes: [[2, 9], [10, 9], [6, 9]], pre: PRE, posts: [K(-6, 21), K(6, 21), K(0, 27)] },
  { name: 'THE SWITCHES', look: 1, nest: [6, 1], holes: [[3, 9], [9, 9]], pre: PRE, posts: [K(0, 29, 1.0)],
    switches: [{ x: -9, y: 16, l: 4.4 }, { x: 9, y: 16, l: 4.4, p: 1 }, { x: -4, y: 22, l: 4.4, p: 1 }, { x: 4, y: 22, l: 4.4 }] },
  { name: 'THE BIG WHEEL', look: 2, nest: [6, 0], holes: [[2, 9], [10, 9]], pre: [[2, 6], [10, 6], [1, 5], [11, 5], [3, 8], [9, 8], [2, 4], [10, 4]], posts: [K(-9, 25, 1), K(9, 25, 1)],
    turns: [{ x: 0, y: 21, l: 11 }] },
  { name: 'THE BELTS', look: 3, nest: [6, 1], holes: [[6, 9], [1, 8], [11, 8]], pre: PRE, posts: [K(-5, 24, 1.1), K(5, 24, 1.1)],
    belts: [...[8, 7, 6, 5].map((r) => [6, r, 0, -1]), ...[7, 6, 5, 4, 3].flatMap((r) => [[1, r, 0, -1], [11, r, 0, -1]]), [1, 2, 1, 0], [2, 2, 1, 0], [3, 2, 1, 0], [11, 2, -1, 0], [10, 2, -1, 0], [9, 2, -1, 0]] },
  { name: 'THE MAINSPRING', look: 4, nest: [6, 1], holes: [[3, 9], [9, 9], [6, 9]], pre: PRE, posts: [K(0, 25, 1.1)],
    turns: [{ x: -7, y: 20, l: 6.4 }, { x: 7, y: 20, l: 6.4, d: -1 }], switches: [{ x: 0, y: 19, l: 4.2 }], belts: [[6, 8, 1, 0], [7, 8, 1, 0], [0, 6, 0, -1], [0, 5, 0, -1], [0, 4, 0, -1], [12, 6, 0, -1], [12, 5, 0, -1], [12, 4, 0, -1]] },
  { name: 'THE HIGH NEST', look: 5, nest: [6, 4], holes: [[1, 8], [11, 8], [6, 9]], pre: [[1, 5], [11, 5], [2, 7], [10, 7], [4, 8], [8, 8], [3, 6], [9, 6], [1, 3], [11, 3]], posts: [K(-9, 13, 1), K(9, 13, 1)],
    switches: [{ x: -5, y: 23, l: 4.2 }, { x: 5, y: 23, l: 4.2, p: 1 }, { x: -5, y: 15, l: 4.2, p: 1 }, { x: 5, y: 15, l: 4.2 }] },
  { name: 'RUSH HOUR', look: 6, nest: [6, 1], holes: [[2, 9], [10, 9], [6, 9]], pre: PRE, posts: [K(0, 24, 1.1)],
    belts: [...Array.from({ length: 12 }, (_, c) => [c, 7, 1, 0]).filter((q) => q[0] !== 6), ...Array.from({ length: 12 }, (_, c) => [c + 1, 4, -1, 0]).filter((q) => q[0] !== 6)] },
  { name: 'TWO WHEELS', look: 7, nest: [6, 0], holes: [[1, 8], [11, 8], [6, 9]], pre: PRE, posts: [K(-11, 14.6, 0.9), K(11, 14.6, 0.9)],
    turns: [{ x: -5, y: 23, l: 8 }, { x: 5, y: 16, l: 8, d: -1 }] },
];
const THEMES = [['kettle', 'KETTLE PARTY'], ['runner', 'THE STAMPEDE'], ['lid', 'WALL OF LIDS'], ['mole', 'DIPPERS EVERYWHERE'], ['kite', 'KITE SEASON'], ['mason', 'BUILDING SITE'], ['tank', 'HEAVY MOB'], ['cannon', 'GULPER ROW'], ['winder', 'ALL WOUND UP']];
// '?' is the toy sent against the way he broke most of them last time
const W = [
  { pre: 6, gap: 3, l: 'nip nip nip nip nip nip nip nip' },
  { pre: 8, gap: 2, l: 'nip nip runner nip nip runner nip nip runner nip runner' },
  { pre: 9, gap: 2, l: 'nip lid nip lid nip nip ? nip runner lid nip runner ? nip' },
  { pre: 8, gap: 2, l: 'nip cannon nip nip runner nip lid nip nip runner nip' },
  { pre: 9, gap: 1, l: 'nip kettle nip nip nip runner kettle ? nip nip cannon nip ? kettle' },
  { pre: 10, gap: 1, l: 'lid lid cannon nip runner kettle ? nip nip lid runner kettle ? cannon nip nip' },
  { pre: 8, gap: 1, l: 'mason nip nip nip runner nip ? mason nip runner nip kettle nip' },
  { pre: 8, gap: 1, l: 'mole nip mole nip nip mole ? runner mason mole nip nip kettle mole ?' },
  { pre: 9, gap: 1, l: 'mason lid mole cannon runner nip nip ? kettle mole lid mason nip ? runner runner nip' },
  { pre: 9, gap: 1, l: 'kite nip kite nip nip runner kite ? kite nip kettle kite nip runner ?' },
  { pre: 10, gap: 1, l: 'winder nip nip nip lid nip runner ? nip winder kettle nip kite nip mole ? nip' },
  { pre: 10, gap: 1, l: 'winder lid lid kite cannon mason nip nip ? runner kettle kite winder mole ? nip runner nip' },
  { pre: 9, gap: 1, l: 'tank nip nip nip runner ? nip kettle nip tank lid nip runner ? nip' },
  { pre: 10, gap: 1, l: 'tank winder nip nip cannon kite lid ? mole kettle tank mason runner ? kite nip nip kettle' },
  { pre: 10, gap: 1, l: 'tank winder tank kite lid lid ? kettle cannon mole mason runner runner ? tank winder kite kettle nip nip' },
];
export const COUNTER = { direct: 'lid', chain: 'spread', bank: 'kite', bounce: 'runner', unwind: 'runner' };
export function buildWave(n, stats, rand) {
  let d = W[n], list, theme = null;
  if (!d) { const pool = ['nip', 'nip', 'nip', 'runner', 'runner', 'lid', 'cannon', 'kettle', 'mason', 'mole', 'kite', 'kite', 'winder', 'tank']; const m = Math.min(70, 40 + 2 * (n - 15)); list = []; theme = THEMES[(n - 15) % THEMES.length]; const big = ['tank', 'winder', 'cannon', 'mason'].includes(theme[0]); for (let i = 0; i < m; i++) list.push(i % 6 === 5 ? '?' : i % (big ? 4 : 2) === 0 ? theme[0] : big ? ['nip', 'runner', 'lid', 'nip'][Math.floor(rand() * 4)] : pool[Math.floor(rand() * pool.length)]); d = { pre: 10, gap: n > 17 ? 1 : 2 }; }
  else list = d.l.split(' ');
  const tot = stats.direct + stats.bank + stats.chain + stats.bounce; let saw = 'direct', bv = -1;
  for (const [k, w] of [['direct', 1], ['bank', 1.3], ['chain', 0.62], ['bounce', 0.8]]) if (stats[k] * w > bv) { bv = stats[k] * w; saw = k; }
  let bring = COUNTER[saw], spread = false; if (bring === 'spread') { spread = true; bring = 'runner'; }
  if (n < 9 && bring === 'kite') bring = 'runner';
  list = list.map((k) => k === '?' ? bring : k);
  // the crowd: plain thieves mixed in, so every wave is a field to bowl and not a list
  const want = [10, 16, 20, 22, 24, 26, 26, 28, 30, 31, 33, 35, 35, 39, 46][n] ?? 0; for (let i = 1; list.length < want; i += 3) list.splice(Math.min(i, list.length), 0, (n > 4 && i % 2) ? 'runner' : 'nip');
  return { theme: theme && theme[1], list, pre: d.pre, gap: d.gap, spread, learn: tot && n > 1 ? { saw, bring: spread ? 'spread' : bring } : null };
}
export const UPGRADES = [
  { id: 'long', name: 'LONG BAR', say: 'half as long again' },
  { id: 'hot', name: 'HOT BAR', say: 'the ball leaves it faster' },
  { id: 'twin', name: 'TWIN BAR', say: 'a second bar, mirrored' },
  { id: 'heavy', name: 'HEAVY BALL', say: 'goes straight through toys' },
  { id: 'spring', name: 'LOOSE SPRINGS', say: 'broken toys fly twice as far' },
  { id: 'blast', name: 'THIRD ONE BLOWS', say: '3 in one flip: bang' },
  { id: 'oil', name: 'OILED', say: 'every third flip winds nothing' },
  { id: 'glue', name: 'STICKY BAR', say: 'hold right button: catch, carry, let go' },
  { id: 'unwind', name: 'LONG UNWIND', say: 'side keys turn them back 4' },
];
