// THE LIST OF PLACES, in pieces of a few thousand (data/places/list; tools/geo-list.py says what is in them): a game begins as soon as one is there, the others come behind it. It may hold 50,000 (Akiman, 28 Dec 11:35).
// A place goes by its number, from 1, its place in the list, which never changes: that is what is sent, and what each has seen is a bit a number (Marks). All of it lies in columns of numbers; a row is made only when it is asked for.
import { numberOf } from './mly.js';
const RAD = Math.PI / 180, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', OF = new Map([...B64].map((c, i) => [c, i]));
export function bytesOf(s) { const o = new Uint8Array(Math.floor(s.length * 3 / 4)); let v = 0, b = 0, k = 0; for (let i = 0; i < s.length; i++) { v = (v << 6) | (OF.get(s[i]) || 0); b += 6; if (b >= 8) { b -= 8; o[k++] = (v >> b) & 255; v &= (1 << b) - 1; } } return o; }
export function textOf(A) { let s = '', v = 0, b = 0, n = A.length; while (n && !A[n - 1]) n--; for (let i = 0; i < n; i++) { v = (v << 8) | A[i]; b += 8; while (b >= 6) { b -= 6; s += B64[(v >> b) & 63]; v &= (1 << b) - 1; } } return b ? s + B64[(v << (6 - b)) & 63] : s; }
// a set of place numbers, a bit each
export class Marks {
  constructor(s = '') { this.A = bytesOf(typeof s === 'string' ? s : ''); }
  has(n) { return n >> 3 < this.A.length && ((this.A[n >> 3] >> (n & 7)) & 1) === 1; }
  room(n) { if (n > this.A.length) { const B = new Uint8Array(Math.min(20000, n + 512)); B.set(this.A.subarray(0, B.length)); this.A = B; } }
  add(n) { this.room((n >> 3) + 1); this.A[n >> 3] |= 1 << (n & 7); return this; }
  with(o) { this.room(o.A.length); for (let i = 0; i < o.A.length; i++) this.A[i] |= o.A[i]; return this; }
  get size() { let n = 0; for (let v of this.A) while (v) { n += v & 1; v >>= 1; } return n; }
  toString() { return textOf(this.A); }
}

export class Places {
  // I: index.json; get(file) -> a piece
  constructor(I, get) { const n = I.n; Object.assign(this, { I, get, n, era: I.era, there: I.pieces.map(() => false), way: [], P: [], y: new Int32Array(n), x: new Int32Array(n), c: new Uint8Array(n), h: new Uint8Array(n), from: [], heard: [] }); let k = 0; for (const p of I.pieces) { this.from.push(k); k += p.n; } }
  pieceOf(no) { const i = no - 1; if (!(i >= 0 && i < this.n)) return -1; let k = this.from.length - 1; while (this.from[k] > i) k--; return k; }
  load(k) {
    return this.way[k] || (this.way[k] = this.get(this.I.pieces[k].f).then((J) => { const b = this.from[k]; this.y.set(J.y, b); this.x.set(J.x, b); this.c.set(J.c, b); this.h.set(J.h, b); this.P[k] = { i: J.i ? bytesOf(J.i) : null, ids: J.ids, s: Int16Array.from(J.s), a: Uint16Array.from(J.a), t: Int16Array.from(J.t), k: Uint16Array.from(J.k), l: Uint8Array.from(J.l), d: Uint16Array.from(J.d), authors: J.authors, towns: J.towns, u: J.u || {} }; this.there[k] = true; for (const f of this.heard) f(k); return true; }).catch((e) => { this.way[k] = null; console.warn('pogodi: a piece of the list', e); return false; }));
  }
  // number no is wanted now. true: it is there
  need(no) { const k = this.pieceOf(no); if (k < 0) return false; if (!this.there[k]) this.load(k); return this.there[k]; }
  get all() { return this.there.every(Boolean); }
  async rest(breath = () => {}) { for (let k = 0; k < this.there.length; k++) { await this.load(k); await breath(); } return this.all; }
  id(no) { const k = this.pieceOf(no), P = this.P[k], i = no - 1 - this.from[k]; if (!P) return ''; if (P.ids) return P.ids[i]; let s = ''; for (let q = 0; q < 16; q++) s += (q === 4 || q === 6 || q === 8 || q === 10 ? '-' : '') + P.i[i * 16 + q].toString(16).padStart(2, '0'); return s; }
  row(no) {
    const k = this.pieceOf(no), P = this.P[k]; if (!P || !this.h[no - 1]) return null; const i = no - 1 - this.from[k], id = this.id(no), I = this.I, S = P.s[i] < 0 ? P.u[i] : I.servers[P.s[i]], as = (u) => u.replace('{i}', id).replace('{p}', `${id.slice(0, 2)}/${id.slice(2, 4)}/${id.slice(4, 6)}/${id.slice(6, 8)}/${id.slice(9)}`).replace('{m}', () => numberOf(id)); if (!S) return null;
    return { no, id, lat: this.y[no - 1] / 1e5, lon: this.x[no - 1] / 1e5, land: I.lands[this.c[no - 1]], name: I.names[this.c[no - 1]], hard: this.h[no - 1], soft: as(S[0]), sharp: as(S[1]), author: P.authors[P.a[i]], licence: I.licences[P.l[i]], date: new Date(P.d[i] * 864e5).toISOString().slice(0, 10), town: P.t[i] < 0 ? null : [P.towns[P.t[i]], P.k[i] / 10] };
  }
  theirs(no) { const k = this.pieceOf(no), P = this.P[k]; if (!P || !this.h[no - 1]) return false; const s = P.s[no - 1 - this.from[k]]; return s >= 0 && this.I.servers[s][0].includes('{m}'); }   // one of Mapillary's
  where(no) { return this.h[no - 1] ? [this.y[no - 1] / 1e5, this.x[no - 1] / 1e5] : null; }
  // the nearest of ours to a spot, with how far
  nearest(lat, lon, not = () => false) {
    const c = Math.cos(lat * RAD), T = []; for (let i = 0; i < this.n; i++) { if (!this.h[i]) continue; const y = this.y[i] / 1e5, a = Math.sin((y - lat) * RAD / 2), b = Math.sin((this.x[i] / 1e5 - lon) * RAD / 2), d = a * a + c * Math.cos(y * RAD) * b * b; if (T.length < 6 || d < T[T.length - 1][0]) { T.push([d, i + 1]); T.sort((p, q) => p[0] - q[0]); if (T.length > 6) T.pop(); } }
    for (const [d, no] of T) { const r = this.row(no); if (r && !not(r.id)) return { ...r, km: 12742 * Math.asin(Math.min(1, Math.sqrt(d))) }; } return null;
  }
}
