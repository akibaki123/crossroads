// The flats: 5 windows by 3 floors, 20 lines, a power cut for a bonus. Pure. (Plays like Towering Fortunes, 96.5%, at most 6,422 bets.) Everything is counted in QUARTERS of a bet, so a bet is a multiple of 4.
// Published: the pays below but the wild's three and four, the bonus and its times. Ours: the strips, the sums on the curtains, 30% a try.
export const SYM = ['man', 'baba', 'cat', 'kid', 'tv', 'wash', 'flowers', 'cage', 'coffee', 'jars', 'blind', 'money'], WILD = 0, BLIND = 10, MONEY = 11, COLS = 5, ROWS = 3, FLOORS = 11;
export const PAY = [[20, 200, 1000], [8, 80, 200], [6, 20, 150], [6, 20, 80], [2, 10, 40], [2, 8, 30], [2, 6, 20], [1, 4, 10], [1, 4, 10], [1, 4, 10]];   // three, four, five alike from the left, in quarters of the bet
export const LINES = ['11111', '00000', '22222', '01210', '21012', '10001', '12221', '00122', '22100', '10121', '12101', '01110', '21112', '01010', '21212', '11011', '11211', '00200', '22022', '02220'].map((s) => [...s].map(Number));   // which floor of the three, 0 = the top one
export const TURNS = [0, 22, 14, 14, 12, 12, 11, 9, 9, 9];                            // what the drawn blinds go up on, how often
export const SUMS = [[1, 464], [2, 270], [4, 170], [8, 71], [20, 18], [40, 5], [100, 2]];   // on a curtain: quarters of a bet, how often in 1000
export const TRY = 0.3, TRIES = 3, TIMES = [1, 1, 1, 1, 1, 1, 2, 5, 10, 20, 30, 100], MOST = 6422 * 4;
const strip = (s) => [...s].map((q) => 'WbckTwfgojB$'.indexOf(q));
export const STRIPS = ['jffwjfTogfjoow$bjTWwwgocgjBBkjoo', 'wwwggkWwojjcbgjwfwTggcojjBBfcof$', 'gbogkgkBBjTo$ojgWoTgogfowgocjToo', 'fbkWffoTTTcf$kkjjwgfkTkBBfTTTwkf', 'fbgjfccBBgokkffkWgjkogTkwgwkb$gj'].map(strip);
export const cell = (c, r) => c * ROWS + r;                                          // a window of the three floors: column, floor from the top
export const timesOf = (L) => TIMES[L.length], colPay = (L) => L.reduce((a, b) => a + b, 0) * TIMES[L.length];
export function lineWin(L) { // five symbols -> [symbol, how many, pays]
  let w = 0; while (w < COLS && L[w] === WILD) w++; if (w === COLS) return [WILD, 5, PAY[WILD][2]]; const s = L[w]; let best = w >= 3 ? [WILD, w, PAY[WILD][w - 3]] : null; if (s >= BLIND) return best;
  let n = w; while (n < COLS && (L[n] === WILD || L[n] === s)) n++; if (n >= 3 && (!best || PAY[s][n - 3] > best[2])) best = [s, n, PAY[s][n - 3]]; return best;
}
export function settle(g) { // fifteen windows, the blinds already up -> { sum (quarters), cells that won }
  let sum = 0; const cells = new Set(); for (const l of LINES) { const w = lineWin(l.map((r, c) => g[cell(c, r)])); if (w) { sum += w[2]; for (let c = 0; c < w[1]; c++) cells.add(cell(c, l[c])); } } return { sum, cells: [...cells].sort((a, b) => a - b) };
}
export const start = () => ({ g: [1, 9, 4, 6, 2, 7, 5, 0, 8, 3, 7, 6, 9, 4, 2], v: {}, n: 4, b: null });
const sumOf = (rng) => SUMS[rng.weigh(SUMS.map((s) => s[1]))][0];
export function roll(rng, bet, state) {
  if (state.b) return again(rng, state);
  const g = []; for (const S of STRIPS) { const i = rng.int(S.length); for (let r = 0; r < ROWS; r++) g.push(S[(i + r) % S.length]); }
  const turn = g.includes(BLIND) ? rng.weigh(TURNS) : 0, up = g.map((s) => (s === BLIND ? turn : s)), v = {}; g.forEach((s, i) => { if (s === MONEY) v[i] = sumOf(rng); });
  const R = settle(up), n = Object.keys(v).length; let b = null;
  if (n >= 3) b = { n: bet.n, won: R.sum, c: Array.from({ length: COLS }, (_, c) => [2, 1, 0].map((r) => v[cell(c, r)]).filter(Boolean)), t: Array(COLS).fill(TRIES) };
  return { pay: Math.min(MOST, R.sum) * bet.n / 4, show: { g, turn, v, win: R.cells, cut: !!b }, state: { g: up, v, n: bet.n, b } };
}
// one try of every column that still has one. All sums are paid together when the last column is closed (or the most is reached).
function again(rng, state) {
  const b = state.b, c = b.c.map((L) => L.slice()), t = b.t.slice(), hit = t.map((k, i) => { if (!k) return -1; if (rng.next() >= TRY) { t[i]--; return 0; } const v = sumOf(rng); c[i].push(v); t[i] = c[i].length >= FLOORS ? 0 : TRIES; return v; });
  const sum = c.reduce((a, L) => a + colPay(L), 0), full = b.won + sum >= MOST, end = full || t.every((k) => !k);
  return { pay: end ? Math.min(MOST - b.won, sum) * b.n / 4 : 0, show: { hit, c, t, n: b.n, end, full }, state: { ...state, b: end ? null : { ...b, c, t } } };
}
