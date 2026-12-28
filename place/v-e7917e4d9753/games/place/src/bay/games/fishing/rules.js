// The fishing slot: 5 reels of 3, 10 lines, free spins in which a fisherman collects the fish. Pure. (Plays like Big Bass Bonanza, 96.71%, at most 2,100 bets.) Everything is counted in HALVES of a bet, so a bet is even.
// Published: the pays, what a fish can carry, 10 / 15 / 20 free spins, every 4th fisherman 10 more and x2, x3, x10. Ours: the strips and how often a fish carries what (searched so that the exact sum is 96.71%).
export const SYM = ['float', 'rod', 'lure', 'box', 'fish', 'boot', 'tyre', 'can', 'bottle', 'bones', 'bell', 'man'], FISH = 4, BELL = 10, MAN = 11, COLS = 5, ROWS = 3;
const JUNK = [0, 1, 5, 20];
export const PAY = [[1, 10, 40, 400], [0, 6, 30, 200], [0, 4, 20, 100], [0, 4, 20, 100], [0, 2, 10, 40], JUNK, JUNK, JUNK, JUNK, JUNK];   // two, three, four, five alike from the left, in halves of the bet
export const LINES = ['11111', '00000', '22222', '01210', '21012', '12221', '10001', '22100', '00122', '21110'].map((s) => [...s].map(Number));   // which of the three, 0 = the top one
export const WORTH = [[2, 22000], [5, 10000], [10, 4400], [15, 1800], [20, 1000], [25, 559], [50, 240], [2000, 1]];   // what a fish carries: bets, how often in 40000
export const FREE = [0, 0, 0, 10, 15, 20], TIMES = [1, 2, 3, 10], EVERY = 4, MORE = 10, MOST = 2100 * 2, HANG = 20;
const strip = (s) => [...s].map((q) => 'FRLT$btcyoB@'.indexOf(q));
export const STRIPS = ['boT$RT$BbLtRyRTFbtoFycTyR$c$co', 'RcLcoR$BobFT$RLoy$TtcboRFRoy$y', 'BTcRF$LF$R$byFToyRby$RFtTc$FT', 'Fybo$tF$TFRyFcTyFt$$TcBTLFRcoR', 'tRFTt$ToFTyb$TRFT$FLyRb$FcTBR'].map(strip);
export const STRIPS2 = ['tcbLbo$To$$coytTRbcybRt$bctF@bTtcy$oF$$RtLoycyo$RbyFLTtcyo', 'tFTRy$o$btLcFotyoR@ocyTob$RFbToybt$Tb$bR$ctL$cLctcLyoytcb$', 'L$cLRcycy$bcobt$TtRoFLTyt$bo$F$ybTt$Ro@cybLoytoTFcb$tbRyco', '$t$bRL$$cboy$FtyoRcT$t$cLoRtFcbybTbycTto$LF@btycyoRotLTybo', '$cRtbLTbLRbL$oyTL$Fyc@tTbyRc$otocFc$tobcRtot$otFbyTyF$$byc'].map(strip);   // in the free spins: the fisherman is on them, no bells
export const cell = (c, r) => c * ROWS + r;
export function lineWin(L) { // five symbols -> [how many, pays]; the fisherman stands for anything that pays
  let w = 0; while (w < COLS && L[w] === MAN) w++; if (w === COLS) return [5, PAY[0][3]]; const best = w >= 2 ? [w, PAY[0][w - 2]] : [0, 0], s = L[w]; if (s >= BELL) return best;
  let n = w; while (n < COLS && (L[n] === MAN || L[n] === s)) n++; return n >= 2 && PAY[s][n - 2] > best[1] ? [n, PAY[s][n - 2]] : best;
}
export function settle(g) { // fifteen symbols -> { sum (halves), cells that won }
  let sum = 0; const cells = new Set(); for (const l of LINES) { const [n, p] = lineWin(l.map((r, c) => g[cell(c, r)])); if (p) { sum += p; for (let c = 0; c < n; c++) cells.add(cell(c, l[c])); } } return { sum, cells: [...cells].sort((a, b) => a - b) };
}
export const start = () => ({ g: [5, 4, 8, 7, 1, 9, 3, 6, 4, 9, 5, 7, 2, 8, 6], v: { 1: 5, 8: 10 }, n: 2, b: null, last: { hung: [[2, 2], [5, 5], [2, 2]], sum: 0, n: 2 } });
const draw = (rng, S) => { const g = [], v = {}; for (const s of S) { const i = rng.int(s.length); for (let r = 0; r < ROWS; r++) g.push(s[(i + r) % s.length]); } g.forEach((s, i) => { if (s === FISH) v[i] = WORTH[rng.weigh(WORTH.map((w) => w[1]))][0]; }); return { g, v }; };
export function roll(rng, bet, state) {
  if (state.b) return again(rng, state);
  const { g, v } = draw(rng, STRIPS), R = settle(g), k = g.filter((s) => s === BELL).length, b = FREE[k] ? { n: bet.n, won: R.sum, sum: 0, left: FREE[k], men: 0, lv: 0, hung: [], took: 0 } : null;
  return { pay: R.sum * bet.n / 2, show: { g, v, win: R.cells, go: b ? b.left : 0 }, state: { g, v, n: bet.n, b, last: state.last } };
}
// one free spin. Ten more are earned at the 4th, 8th and 12th fisherman and begin, with their times, when the spins before them are used up. All of it is paid together at the end.
//   hung: the fish on the line, [what it carries, what it made (bets)], the last HANG of them; took: how many were taken in all
function again(rng, state) {
  const b = { ...state.b, hung: state.b.hung.slice() }, { g, v } = draw(rng, STRIPS2), R = settle(g), men = g.filter((s) => s === MAN).length, x = TIMES[b.lv], got = men ? Object.keys(v).map((i) => [+i, v[i], v[i] * x * men]) : [];
  b.left--; b.men += men; b.sum += R.sum + got.reduce((a, q) => a + q[2] * 2, 0); b.took += got.length; for (const q of got) b.hung.push([q[1], q[2]]); b.hung = b.hung.slice(-HANG);
  const full = b.won + b.sum >= MOST; let up = false; if (full) b.sum = MOST - b.won; else if (!b.left && Math.floor(b.men / EVERY) > b.lv && b.lv < 3) { b.lv++; b.left = MORE; up = true; }
  const end = full || !b.left; return { pay: end ? b.sum * b.n / 2 : 0, show: { g, v, win: R.cells, line: R.sum, men, got, up, end, full, x, n: b.n, b }, state: { g, v, n: b.n, b: end ? null : b, last: end ? { hung: b.hung, sum: b.sum, n: b.n } : state.last } };
}
