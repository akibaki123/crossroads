// THE ROULETTE KIT, the sums: single zero, every bet a cloth has, what it covers and pays, where on the cloth it lies, which one a pointer means. Pure (no three.js).
// A bet's name (`on`): 's17' one number · 'v14.17' split · 't13' street (13 14 15) · 'z1' 0 1 2, 'z2' 0 2 3 · 'c14' corner (14 15 17 18) · 'f' first four · 'l13' six line (13 to 18) · 'd0..2' dozen · 'k0..2' column · 'red black odd even low high'.
// A table with several cloths puts the cloth before it: 'b:s17'. The cloth's own grid: u along the numbers (0..12, the zero -1..0, the column bets 12..13), w across (0..3 numbers, 3 6 9 at 0; then dozens to DOZ, the even bets to END).
export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];   // the single-zero wheel, clockwise
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');
export const DOZ = 3.8, END = 4.75, colOf = (n) => Math.floor((n - 1) / 3), rowOf = (n) => 2 - ((n - 1) % 3);
const all = Array.from({ length: 36 }, (_, i) => i + 1), EVEN = ['low', 'even', 'red', 'black', 'odd', 'high'];
export const BETS = {};
const put = (on, nums, pays, u, w, box) => { BETS[on] = { on, nums, pays, u, w, box }; };   // box: [u0, w0, u1, w1] of a field that isn't a number
put('s0', [0], 35, -0.5, 1.5);
for (const n of all) {
  const c = colOf(n), r = rowOf(n); put('s' + n, [n], 35, c + 0.5, r + 0.5);
  if (c < 11) put(`v${n}.${n + 3}`, [n, n + 3], 17, c + 1, r + 0.5); if (r > 0) put(`v${n}.${n + 1}`, [n, n + 1], 17, c + 0.5, r);
  if (r === 2) { put('t' + n, [n, n + 1, n + 2], 11, c + 0.5, 3); if (c < 11) put('l' + n, [n, n + 1, n + 2, n + 3, n + 4, n + 5], 5, c + 1, 3); }
  if (r > 0 && c < 11) put('c' + n, [n, n + 1, n + 3, n + 4], 8, c + 1, r);
}
for (const n of [1, 2, 3]) put('v0.' + n, [0, n], 17, 0, rowOf(n) + 0.5);
put('z1', [0, 1, 2], 11, 0, 2); put('z2', [0, 2, 3], 11, 0, 1); put('f', [0, 1, 2, 3], 8, 0, 3);
for (let i = 0; i < 3; i++) { put('d' + i, all.filter((n) => Math.floor((n - 1) / 12) === i), 2, i * 4 + 2, (3 + DOZ) / 2, [i * 4, 3, i * 4 + 4, DOZ]); put('k' + i, all.filter((n) => rowOf(n) === i), 2, 12.5, i + 0.5, [12, i, 13, i + 1]); }
const IS = { low: (n) => n < 19, high: (n) => n > 18, odd: (n) => n % 2, even: (n) => n % 2 === 0, red: (n) => REDS.has(n), black: (n) => !REDS.has(n) };
EVEN.forEach((k, i) => put(k, all.filter(IS[k]), 1, i * 2 + 1, (DOZ + END) / 2, [i * 2, DOZ, i * 2 + 2, END]));

export const split = (on) => { const s = String(on), i = s.indexOf(':'); return i < 0 ? ['', s] : [s.slice(0, i), s.slice(i + 1)]; };
export const betOf = (on) => { const k = split(on)[1]; return Object.hasOwn(BETS, k) ? BETS[k] : null; };
// what a bet of n gives back when `win` falls, the bet itself in it
export const payOf = (on, n, win) => { const b = betOf(on); return b && b.nums.includes(win) ? n * (b.pays + 1) : 0; };
export const settle = (bets, win) => { const pay = {}; for (const b of bets) { const p = payOf(b.on, b.n, win); if (p) pay[b.seat] = (pay[b.seat] || 0) + p; } return pay; };
// the bet a pointer at (u, w) means, or null: near a line the line, near a crossing the corner
const EU = 0.24, EW = 0.2;
export function betAt(u, w) {
  if (w < -0.1 || w > END || u < -1 || u > 13) return null; if (w > 3 + EW) { if (u < 0 || u >= 12) return null; return w < DOZ ? 'd' + Math.floor(u / 4) : EVEN[Math.floor(u / 2)]; }
  if (u >= 12) return w < 3 ? 'k' + Math.max(0, Math.floor(w)) : null; if (u < -EU) return w <= 3 ? 's0' : null;
  const cu = Math.round(u), nu = Math.abs(u - cu) < EU && cu < 12, cw = Math.round(w), nw = Math.abs(w - cw) < EW && cw > 0;
  if (cu === 0 && nu) { if (nw) return cw === 3 ? 'f' : cw === 2 ? 'z1' : 'z2'; return 'v0.' + (3 - Math.min(2, Math.max(0, Math.floor(w)))); }
  const c = Math.min(11, Math.max(0, Math.floor(u))), r = Math.min(2, Math.max(0, Math.floor(w))), at = (c, r) => c * 3 + 3 - r;
  if (nw && cw === 3) return nu ? 'l' + at(cu - 1, 2) : 't' + at(c, 2);
  if (nu && nw) return 'c' + at(cu - 1, cw); if (nu) return `v${at(cu - 1, r)}.${at(cu, r)}`; if (nw) return `v${at(c, cw)}.${at(c, cw) + 1}`; return 's' + at(c, r);
}
