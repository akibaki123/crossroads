// CHIPS AS THINGS: a pile knows which chips are in it, so what he bets are chips out of his own stack, the pot is what everybody has put there, and what the winner gets is the pot. Pure but for the drawing (cards-kit's Chips).
//   vis: what of it is drawn, when the rest lies elsewhere just now (a friend plays with his: theirs.js)
//   split(n) a man's stack worth n, small ones too        take(L, n) out of L exactly n (a big one is changed when there is no other way)
import { WORTH, CHIP } from '../cards-kit/cards.js';
export const sum = (L) => L.reduce((s, k, i) => s + k * WORTH[i], 0);
export function split(n) { const m = Math.floor(n / 10), a = m % 5 + (m >= 14 ? 10 : m >= 9 ? 5 : 0), r = (m - a) / 5, b = r < 0 ? 0 : r % 2 + (r >= 14 ? 6 : r >= 6 ? 4 : 0), q = r < 0 ? 0 : (r - b) / 2, c = q % 5 + (q >= 14 ? 10 : q >= 9 ? 5 : 0); return m < 5 ? [0, 0, 0, m] : [(q - c) / 5, c, b, a]; }
const pick = (L, n, i = 0) => { if (!n) return L.map(() => 0); if (i > 3) return null; for (let k = Math.min(L[i], Math.floor(n / WORTH[i])); k >= 0; k--) { const r = pick(L, n - k * WORTH[i], i + 1); if (r) { r[i] = k; return r; } } return null; };
export function take(L, n) { for (let g = 0; g < 40; g++) { const r = pick(L, n); if (r) { r.forEach((k, i) => { L[i] -= k; }); return r; } let i = 3; while (i >= 0 && !(L[i] && WORTH[i] > 10 && WORTH[i] > (n % WORTH[i]) && n % WORTH[i])) i--; if (i < 0) i = L.findIndex((k, j) => k && j < 3); if (i < 0) break; L[i]--; L[i + 1] += [5, 2, 5][i]; } for (let i = 0; i < 4; i++) L[i] = 0; return split(n); }
const HEAP = [[0, 0], [1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87], [1.5, 0.87], [1.5, -0.87], [2, 0]], MAX = 15, S = CHIP.r * 2 + 0.003;
export class Pile {
  constructor(chips, L, x, z, yaw = 0, row = false) { Object.assign(this, { chips, L: L.slice(), yaw, row, it: [], _x: x, _y: 0, _z: z, gone: false }); (chips.piles = chips.piles || new Set()).add(this); this.set(); }
  get x() { return this._x; } set x(v) { this._x = v; this.dirty = 1; } get z() { return this._z; } set z(v) { this._z = v; this.dirty = 1; } get y() { return this._y; } set y(v) { this._y = v; this.dirty = 1; }
  get n() { return sum(this.L); } get high() { return this.top * CHIP.h; }
  set() { if (this.gone) return this; // columns: of one colour side by side (his stack), or thrown together (a bet, the pot)
    for (const q of this.it) this.chips.drop(q); this.it = []; this.top = 0; const C = []; if (this.row) (this.vis || this.L).forEach((k, i) => { for (; k > 0; k -= MAX) C.push([[i, Math.min(MAX, k)]]); }); else { let col = [], h = 0; const big = this.L.reduce((a, b) => a + b, 0) > 40 ? 20 : 12; this.L.forEach((k, i) => { while (k > 0) { const m = Math.min(k, big - h); col.push([i, m]); h += m; k -= m; if (h >= big) { C.push(col); col = []; h = 0; } } }); if (col.length) C.push(col); }
    C.forEach((col, j) => { let h = 0; const [u, v] = this.row ? [j - (C.length - 1) / 2, 0] : HEAP[j % 10]; for (const [i, k] of col) { const q = this.chips.make(WORTH[i], { of: k }); q.u = u * S; q.v = v * S; q.h = h * CHIP.h; q.yaw = ((i * 7 + j * 3) % 5) * 0.3; this.it.push(q); h += k; } this.top = Math.max(this.top, h); }); this.wide = C.length; this.dirty = 1; return this;
  }
  add(L) { this.vis = null; L.forEach((k, i) => { this.L[i] += k; }); return this.set(); }
  take(n) { this.vis = null; const r = take(this.L, n); this.set(); return r; }
  place(top) { if (!this.dirty) return; this.dirty = 0; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); for (const q of this.it) { q.x = this._x + q.u * c + q.v * s; q.z = this._z - q.u * s + q.v * c; q.y = top + this._y + q.h; } }
  drop() { for (const q of this.it) this.chips.drop(q); this.it = []; this.gone = true; this.chips.piles.delete(this); }
}
