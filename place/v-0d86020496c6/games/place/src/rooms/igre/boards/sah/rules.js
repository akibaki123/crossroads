// CHESS, the rules alone: pure numbers, no table and no picture. A position P is plain and small, so it goes to every page as it is:
//   { b: 64 letters from a1 to h8 ('P' white, 'p' black, '.' nothing), s: whose move (0 white, 1 black), c: who may still castle (1 K, 2 Q, 4 k, 8 q), e: the field a pawn may take in passing, or -1, h: half moves since a pawn moved or something was taken }
// Fields are 0..63, a1 0, h1 7, a2 8. Inside, a board of 128 so that the edge is one test (`Pos`). A move is a number: from | to << 7 | what it is << 14 (1 castles, 2 in passing, 3 a queen, 4 a pawn's two steps).
const L = ' PNBRQK', N = [31, 33, 14, 18, -31, -33, -14, -18], B = [15, 17, -15, -17], R = [1, 16, -1, -16], Q = [...B, ...R], to88 = (q) => ((q >> 3) << 4) | (q & 7), to64 = (q) => ((q >> 4) << 3) | (q & 7);
export const START = () => ({ b: 'RNBQKBNRPPPPPPPP' + '.'.repeat(32) + 'pppppppprnbqkbnr', s: 0, c: 15, e: -1, h: 0 });
export class Pos {
  constructor(P) { this.b = new Int8Array(128); this.k = [0, 0]; for (let i = 0; i < 64; i++) { const ch = P.b[i]; if (ch === '.') continue; const v = L.indexOf(ch.toUpperCase()), w = ch !== ch.toLowerCase(), q = to88(i); this.b[q] = w ? v : -v; if (v === 6) this.k[w ? 0 : 1] = q; } this.s = P.s; this.c = P.c; this.e = P.e < 0 ? -1 : to88(P.e); this.h = P.h; this.U = []; }
  plain() { let b = ''; for (let i = 0; i < 64; i++) { const v = this.b[to88(i)]; b += v === 0 ? '.' : v > 0 ? L[v] : L[-v].toLowerCase(); } return { b, s: this.s, c: this.c, e: this.e < 0 ? -1 : to64(this.e), h: this.h }; }
  // is field q hit by side s?
  hit(q, s) {
    const b = this.b, g = s ? -1 : 1, d = s ? 16 : -16; for (const a of [q + d - 1, q + d + 1]) if (!(a & 136) && b[a] === g) return true; for (const o of N) { const a = q + o; if (!(a & 136) && b[a] === 2 * g) return true; } for (const o of Q) { const a = q + o; if (!(a & 136) && b[a] === 6 * g) return true; }
    for (let i = 0; i < 8; i++) { const o = Q[i]; let a = q + o; while (!(a & 136)) { const v = b[a] * g; if (b[a]) { if (v === 5 || v === (i < 4 ? 3 : 4)) return true; break; } a += o; } } return false;
  }
  get check() { return this.hit(this.k[this.s], this.s ^ 1); }
  // every move but for the one's own king left in check; caps: only what takes something, or makes a queen
  gen(caps = false) {
    const b = this.b, s = this.s, g = s ? -1 : 1, M = []; for (let q = 0; q < 120; q++) { if (q & 136) { q += 7; continue; } const v = b[q] * g; if (v <= 0) continue;
      if (v === 1) { const d = 16 * g, one = q + d, last = s ? 1 : 6; if (!b[one]) { if (q >> 4 === last) M.push(q | one << 7 | 3 << 14); else if (!caps) { M.push(q | one << 7); if (q >> 4 === (s ? 6 : 1) && !b[one + d]) M.push(q | (one + d) << 7 | 4 << 14); } } for (const a of [one - 1, one + 1]) { if (a & 136) continue; if (b[a] * g < 0) M.push(q | a << 7 | (q >> 4 === last ? 3 << 14 : 0)); else if (a === this.e && !b[a]) M.push(q | a << 7 | 2 << 14); } continue; }
      const D = v === 2 ? N : v === 3 ? B : v === 4 ? R : Q; for (const o of D) { let a = q + o; while (!(a & 136)) { const w = b[a] * g; if (w > 0) break; if (w < 0) { M.push(q | a << 7); break; } if (!caps) M.push(q | a << 7); if (v === 2 || v === 6) break; a += o; } }
      if (v === 6 && !caps) { const c = s ? this.c >> 2 : this.c, h = s ? 112 : 0; if (q === h + 4 && c & 3 && !this.hit(q, s ^ 1)) { if (c & 1 && !b[h + 5] && !b[h + 6] && !this.hit(h + 5, s ^ 1)) M.push(q | (h + 6) << 7 | 1 << 14); if (c & 2 && !b[h + 3] && !b[h + 2] && !b[h + 1] && !this.hit(h + 3, s ^ 1)) M.push(q | (h + 2) << 7 | 1 << 14); } }
    } return M;
  }
  // makes a move; false (and undone) if his own king would stand in check
  make(m) {
    const b = this.b, f = m & 127, t = (m >> 7) & 127, k = m >> 14, s = this.s, g = s ? -1 : 1, v = b[f], x = b[t]; this.U.push(m, x, this.c, this.e, this.h); b[f] = 0; b[t] = k === 3 ? 5 * g : v; this.e = -1; this.h++;
    if (v === g) { this.h = 0; if (k === 2) b[t - 16 * g] = 0; else if (k === 4) this.e = t - 16 * g; } if (x) this.h = 0;
    if (v === 6 * g) { this.k[s] = t; this.c &= s ? 3 : 12; if (k === 1) { const h = t & 112; if ((t & 7) === 6) { b[h + 5] = b[h + 7]; b[h + 7] = 0; } else { b[h + 3] = b[h]; b[h] = 0; } } }
    if (this.c) for (const q of [f, t]) { if (q === 0) this.c &= ~2; else if (q === 7) this.c &= ~1; else if (q === 112) this.c &= ~8; else if (q === 119) this.c &= ~4; }
    this.s = s ^ 1; if (this.hit(this.k[s], s ^ 1)) { this.undo(); return false; } return true;
  }
  undo() { const U = this.U, h = U.pop(), e = U.pop(), c = U.pop(), x = U.pop(), m = U.pop(), b = this.b, f = m & 127, t = (m >> 7) & 127, k = m >> 14; this.s ^= 1; const s = this.s, g = s ? -1 : 1, v = k === 3 ? g : b[t]; b[f] = v; b[t] = x; this.h = h; this.e = e; this.c = c; if (k === 2) b[t - 16 * g] = -g; if (v === 6 * g) { this.k[s] = f; if (k === 1) { const r = t & 112; if ((t & 7) === 6) { b[r + 7] = b[r + 5]; b[r + 5] = 0; } else { b[r] = b[r + 3]; b[r + 3] = 0; } } } }
  legal() { return this.gen().filter((m) => { if (!this.make(m)) return false; this.undo(); return true; }); }
}
export const from = (m) => to64(m & 127), to = (m) => to64((m >> 7) & 127), kind = (m) => m >> 14;
// all a side may do: [[from, to, what it is]]
export const moves = (P) => new Pos(P).legal().map((m) => [from(m), to(m), kind(m)]);
export const inCheck = (P) => new Pos(P).check;
export const kingOf = (P, s) => P.b.indexOf(s ? 'k' : 'K');
// the position after f -> t, or null if that is no move
export function play(P, f, t) { const q = new Pos(P), m = q.legal().find((x) => from(x) === f && to(x) === t); if (m == null) return null; const took = kind(m) === 2 ? t + (P.s ? 8 : -8) : P.b[t] !== '.' ? t : -1; q.make(m); return { P: q.plain(), kind: kind(m), took }; }
// one and the same position for the rule of three: what stands where, whose move, who may castle, what may be taken in passing (only if somebody can)
export function same(P) { let e = ''; if (P.e >= 0) { const q = new Pos(P); if (q.legal().some((m) => kind(m) === 2)) e = P.e; } let b = '', n = 0; for (const ch of P.b) { if (ch === '.') { n++; continue; } if (n) { b += n; n = 0; } b += ch; } return `${b}${P.s}${P.c.toString(16)}${e}`; }
// too little left on the board for anybody to be mated
export function bare(P) { const L = [...P.b].map((ch, i) => [ch, i]).filter(([ch]) => ch !== '.' && ch !== 'K' && ch !== 'k'); if (!L.length) return true; if (L.length === 1) return /[nb]/i.test(L[0][0]); return L.every(([ch]) => /b/i.test(ch)) && new Set(L.map(([, i]) => ((i >> 3) + i) & 1)).size === 1; }
// how it stands: null, or why it is over: 'mate' (whose move it is has lost), 'pat', 'three', 'fifty', 'bare'. seen: how often each position has stood
export function ended(P, seen = {}) { const q = new Pos(P), any = q.legal().length; if (!any) return q.check ? 'mate' : 'pat'; if (bare(P)) return 'bare'; if (P.h >= 100) return 'fifty'; if ((seen[same(P)] || 0) >= 3) return 'three'; return null; }
export function perft(q, d) { if (!d) return 1; let n = 0; for (const m of q.gen()) { if (!q.make(m)) continue; n += d === 1 ? 1 : perft(q, d - 1); q.undo(); } return n; }
export function fen(s) { const [b, w, c, e, h] = s.split(' '); return { b: b.split('/').reverse().map((r) => r.replace(/\d/g, (n) => '.'.repeat(+n))).join(''), s: w === 'b' ? 1 : 0, c: (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0), e: e && e !== '-' ? 'abcdefgh'.indexOf(e[0]) + (+e[1] - 1) * 8 : -1, h: +h || 0 }; }
