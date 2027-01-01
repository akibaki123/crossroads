// The earthquake slot: 5 columns of 3 stones, 10 lines from the left. Every column that has a part in a win drops one stone, and what stands there then pays again, until nothing does. Pure. (Plays like Rise of Giza PowerNudge, 96.49%, at most 4,000 bets.)
// Sums are in TENTHS of a bet (a line's bet), so a bet is a multiple of 10.
// Published: 5 x 3, 10 lines, the drop, crystals (its scarabs) are gathered through a whole play and three of them give 8 free spins, two more for each one more; there the times grow by one with every drop and never go back;
// they go on until something is won; at most 4,000. Not published: the pays, the strips, how often. Those are ours (searched; the exact sum is 96.55%, the doubled plays in it: tools/quake-exact.c).
export const SYM = ['volcano', 'mammoth', 'cat', 'bird', 'fish', 'hand', 'sun', 'spiral', 'wave', 'crystal'], WILD = 0, CRYSTAL = 9, COLS = 5, ROWS = 3;
export const PAY = [[20, 80, 400], [15, 70, 240], [15, 40, 180], [10, 25, 90], [10, 20, 70], [5, 12, 35], [5, 12, 35], [5, 10, 20], [5, 10, 20]];   // three, four, five alike from the left
export const LINES = ['11111', '00000', '22222', '01210', '21012', '10001', '12221', '00122', '22100', '10121'].map((s) => [...s].map(Number));   // which stone of the three, 0 = the top one
export const FIVE = 5, FREE = 8, MORE = 2, MOST = 4000 * 10, LOG = 12, TWICE = 2;                // so many drops in one play: the great wave comes and that play is paid TWICE; free spins; plays the needle remembers
const strip = (s) => [...s].map((q) => 'VMCBFHSOW*'.indexOf(q));
export const STRIPS = [['FOOOBHHCSFMOSBWWCOFHFMSSSH*BHSOW', 'BHSWSSFOBFSOOCCMHVFFHMW*BCHOOOSH', 'HSCFSSOOSOSMWOBCOHHFBBFV*HWCMFHS', 'FWOHSOMCWVMHSFSBFOHCOWSWHB*BCFSO', 'BCCVFSMOSSWW*OCWHBWMSFOHOFBOSFHH'], ['SOOOFSMHFB*FBSSSHOHBCCHHFOCMWWW', 'MVFBWOSCCVOCBFOOHVSW*SSBHHHMHFFS', 'OHOSW*VHBBBOSSFCHVMCHOFVWCFOSFSM', 'CSSCHOOOWBOOHSHVCMMSWFHFFVSW*FBB', 'WWVBBWFSMMOOSS*OBCCCFOHVOHHFSFHH']].map((R) => R.map(strip));   // paid spins, free spins
export const cell = (c, r) => c * ROWS + r, at = (f, c, i) => { const s = STRIPS[f][c]; return s[((i % s.length) + s.length) % s.length]; };
export const windowOf = (f, p) => p.flatMap((i, c) => [0, 1, 2].map((r) => at(f, c, i + r)));
export function lineWin(L) { // five signs -> [how many, pays]
  let w = 0; while (w < COLS && L[w] === WILD) w++; if (w === COLS) return [5, PAY[WILD][2]]; const best = w >= 3 ? [w, PAY[WILD][w - 3]] : [0, 0], s = L[w]; if (s === CRYSTAL) return best;
  let n = w; while (n < COLS && (L[n] === WILD || L[n] === s)) n++; return n >= 3 && PAY[s][n - 3] > best[1] ? [n, PAY[s][n - 3]] : best;
}
export function settle(g) { // fifteen signs -> { sum, cells that won }
  let sum = 0; const cells = new Set(); for (const l of LINES) { const [n, p] = lineWin(l.map((r, c) => g[cell(c, r)])); if (p) { sum += p; for (let c = 0; c < n; c++) cells.add(cell(c, l[c])); } } return { sum, cells: [...cells].sort((a, b) => a - b) };
}
// everything one stop of the columns brings, the same on every page: steps [{ p before, sum, cells, cols that drop }], where it rests, crystals seen
export function chain(f, stops) {
  let p = stops.slice(), crystals = windowOf(f, p).filter((s) => s === CRYSTAL).length; const steps = [];
  for (;;) { const R = settle(windowOf(f, p)); if (!R.sum || steps.length > 38) break; const cols = [...new Set(R.cells.map((i) => Math.floor(i / ROWS)))]; steps.push({ p, sum: R.sum, cells: R.cells, cols }); p = p.map((i, c) => (cols.includes(c) ? (i + STRIPS[f][c].length - 1) % STRIPS[f][c].length : i)); for (const c of cols) if (at(f, c, p[c]) === CRYSTAL) crystals++; }
  return { steps, p, crystals };
}
export const freeOf = (crystals) => (crystals >= 3 ? FREE + MORE * (crystals - 3) : 0);
export const start = () => ({ p: [3, 9, 17, 25, 6], f: 0, n: 50, k: 0, h: 0, b: null, log: [0, 1, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0], last: null });
const stops = (rng, f) => STRIPS[f].map((s) => rng.int(s.length));
// bet.folk: somebody of the crowd plays: everything as for a player, only never five drops in a row (the wave comes on players' plays only).
export function roll(rng, bet, state) {
  if (state.b) return again(rng, state, bet.folk);
  let p, C; do { p = stops(rng, 0); C = chain(0, p); } while (bet.folk && C.steps.length >= FIVE);
  const h = C.steps.length, sum = Math.min(MOST, C.steps.reduce((a, s) => a + s.sum, 0) * (h >= FIVE ? TWICE : 1)), go = freeOf(C.crystals), b = go ? { n: bet.n, won: sum, sum: 0, left: go, m: 1 } : null;
  return { pay: sum * bet.n / 10, show: { p, f: 0, go, big: h >= FIVE }, state: { ...state, p: C.p, f: 0, n: bet.n, k: Math.min(3, C.crystals), h, b, log: [...state.log, h].slice(-LOG) } };
}
// one free spin; all of them are paid together at the end
function again(rng, state, folk) {
  let p, C; do { p = stops(rng, 1); C = chain(1, p); } while (folk && C.steps.length >= FIVE);
  const b = { ...state.b }, h = C.steps.length, m = b.m, was = b.sum, go = freeOf(C.crystals); C.steps.forEach((s, i) => { b.sum += s.sum * (m + i) * (h >= FIVE ? TWICE : 1); }); b.m += h; b.left += go - 1;
  const full = b.won + b.sum >= MOST; if (full) b.sum = MOST - b.won; let on = false; if (!full && !b.left && !b.sum) { b.left = 1; on = true; } const end = full || !b.left;   // (on: nothing won yet, so there is one more)
  return { pay: end ? b.sum * b.n / 10 : 0, show: { p, f: 1, go, big: h >= FIVE, m, was, sum: b.sum, left: b.left, n: b.n, on, end, full }, state: { ...state, p: C.p, f: 1, n: b.n, k: Math.min(3, C.crystals), h, b: end ? null : b, log: [...state.log, h].slice(-LOG), last: end ? { sum: b.sum, m: b.m, n: b.n } : state.last } };
}
