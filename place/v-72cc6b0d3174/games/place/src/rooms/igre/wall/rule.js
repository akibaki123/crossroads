// WHAT THE GLASS SHOWS, for everybody the same: one small state (state.igre.wall), pure. Which picture, or a shuffle of them, or people's own screens over it (share.js); and who has the remote in his hand.
// Everything that comes is the remote's: door.act('igre/remote', { k }).
import { PLACES } from './list.js';
export const WALL = { PER: 210, QUIET: 40, FIELDS: 4 };   // s: how often the shuffle changes, how long it waits for a quiet moment at most; how many screens may be on the wall at once (1 to 4: `fields`)
const N = PLACES.length, num = (v, a, b, d = 0) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d), mix = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const start = () => ({ p: 0, sh: null, by: null, casts: [], n: 0 });   // (casts: [{ by, n, t }]: whose screens are on it, in the order of their places, since when)
// THE SHUFFLE: the same row on every screen, worked out from where it began. All of them come before any comes twice
export function row(sh, k) { let last = sh.p, L = []; for (let b = 0; b <= Math.floor(k / N); b++) { L = [...Array(N).keys()].map((i) => [mix(sh.s + b * 101, i), i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]); if (L[0] === last) L.push(L.shift()); last = L[N - 1]; } return L[k % N]; }
// when the k-th change is: at its time, or as soon after it as nothing is happening in the picture that goes and in the one that comes
export function change(sh, k) { if (!k) return sh.t; const T = sh.t + k * sh.per, a = PLACES[row(sh, k - 1)], b = PLACES[row(sh, k)]; const q = Math.min(WALL.QUIET, sh.per * 0.4); for (let d = 0; d < q; d += 0.5) { let ok = true; for (let e = 0; e <= 6 && ok; e += 1) ok = !a.loud(T + d + e) && !b.loud(T + d + e); if (ok) return T + d; } return T; }
// which picture now: { p, slow: it comes by the shuffle's long change }
export function shown(s, t) { if (!s.sh) return { p: s.p, slow: false }; let k = Math.max(0, Math.floor((t - s.sh.t) / s.sh.per)); if (k && t < change(s.sh, k)) k--; return { p: row(s.sh, k), slow: k > 0 }; }
export function next(s, t) { if (!s.sh) return t; const k = Math.max(0, Math.floor((t - s.sh.t) / s.sh.per)); return k && t < change(s.sh, k) ? change(s.sh, k) : change(s.sh, k + 1); }   // (when the shuffle changes it again)
// where the screens hang when there are k of them, all 16:9 and whole: [middle x, middle y, half the width] in metres along the glass and up; as big as the vault over them lets them be
export const fields = (k) => [[[0, 1.27, 2.2]], [[-1.54, 1.2, 1.5], [1.54, 1.2, 1.5]], [[-1.24, 0.52, 1.2], [1.24, 0.52, 1.2], [0, 1.88, 1.1]], [[-1.14, 1.81, 1.1], [1.14, 1.81, 1.1], [-1.14, 0.5, 1.1], [1.14, 0.5, 1.1]]][Math.max(1, Math.min(4, k)) - 1];
export function rule(s, m, who, t) {
  if (!m) return; const L = s.casts;
  switch (m.k) {
    case 'tap': s.by = who; return;                                                       // (he takes it)
    case 'lay': if (s.by === who) s.by = null; return;                                       // (and puts it down)
    case 'pick': s.by = who; s.p = num(m.p, 0, N - 1) | 0; s.sh = null; s.casts = []; s.n++; return;   // (whoever asks for a picture takes the screens off: it is everybody's wall)
    case 'mix': s.by = who; if (s.sh && !m.per && !L.length) { s.p = shown(s, t).p; s.sh = null; } else if (!s.sh || m.per) s.sh = { t, p: shown(s, t).p, s: Math.floor(t * 1000) % 1e6 + s.n, per: num(m.per, 6, 3600, WALL.PER) }; s.casts = []; s.n++; return;   // (pressed again: it stays with this one)
    case 'cast': { const c = { by: who, n: ++s.n, t, s: m.s ? 1 : 0 }, i = L.findIndex((q) => q.by === who); if (i >= 0) L[i] = c; else if (L.length < WALL.FIELDS) L.push(c); else if (m.take) L[L.reduce((a, q, j) => (q.t < L[a].t ? j : a), 0)] = c; return; }   // (his own screen; where there is no place left he takes that of who is on the longest, if he said so)
    case 'snd': for (const q of L) if (q.by === who && q.n === m.n) q.s = m.s ? 1 : 0; return;      // (s: does it bring a sound)
    case 'uncast': s.casts = L.filter((q) => q.n !== m.n); return;                              // (his own hand, or anybody's; or his page is gone)
  }
}
