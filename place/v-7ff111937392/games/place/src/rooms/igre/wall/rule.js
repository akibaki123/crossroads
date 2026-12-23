// WHAT THE GLASS SHOWS, for everybody the same: one small state (state.igre.wall), pure. Which picture, or a shuffle of them, or a film from YouTube over it; and where the remote is.
// Everything that comes is the remote's: door.act('igre/remote', { k, at? }). at: which of SPOTS he has it at.
import { PLACES } from './list.js';
export const WALL = { PER: 210, QUIET: 40, WAIT: 14, STEP: 10 };   // s: how often the shuffle changes, how long it waits for a quiet moment at most; how long a film waits for the first page that has it running
const N = PLACES.length, num = (v, a, b, d = 0) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d), mix = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const start = () => ({ p: 0, sh: null, by: null, at: 0, tv: null, n: 0, bad: null });
// THE SHUFFLE: the same row on every screen, worked out from where it began. All of them come before any comes twice
export function row(sh, k) { let last = sh.p, L = []; for (let b = 0; b <= Math.floor(k / N); b++) { L = [...Array(N).keys()].map((i) => [mix(sh.s + b * 101, i), i]).sort((x, y) => x[0] - y[0]).map((q) => q[1]); if (L[0] === last) L.push(L.shift()); last = L[N - 1]; } return L[k % N]; }
// when the k-th change is: at its time, or as soon after it as nothing is happening in the picture that goes and in the one that comes
export function change(sh, k) { if (!k) return sh.t; const T = sh.t + k * sh.per, a = PLACES[row(sh, k - 1)], b = PLACES[row(sh, k)]; const q = Math.min(WALL.QUIET, sh.per * 0.4); for (let d = 0; d < q; d += 0.5) { let ok = true; for (let e = 0; e <= 6 && ok; e += 1) ok = !a.loud(T + d + e) && !b.loud(T + d + e); if (ok) return T + d; } return T; }
// which picture now: { p, slow: it comes by the shuffle's long change }
export function shown(s, t) { if (!s.sh) return { p: s.p, slow: false }; let k = Math.max(0, Math.floor((t - s.sh.t) / s.sh.per)); if (k && t < change(s.sh, k)) k--; return { p: row(s.sh, k), slow: k > 0 }; }
export function next(s, t) { if (!s.sh) return t; const k = Math.max(0, Math.floor((t - s.sh.t) / s.sh.per)); return k && t < change(s.sh, k) ? change(s.sh, k) : change(s.sh, k + 1); }   // (when the shuffle changes it again)
// THE FILM: where it is now, s from its beginning. t0 null: it waits for the first page that has it running
export const where = (tv, t) => (tv.on && tv.t0 != null ? Math.max(0, tv.a + t - tv.t0) : tv.a);
export const over = (tv, t) => !!(tv.d > 0 && !tv.live && tv.on && tv.t0 != null && where(tv, t) > tv.d + 1.5);
const ID = /^[\w-]{11}$/;
export function rule(s, m, who, t) {
  if (!m) return; const V = s.tv; if (m.at != null) s.at = num(m.at, 0, 99) | 0;
  switch (m.k) {
    case 'tap': s.by = who; return;                                                       // (he takes it)
    case 'lay': if (s.by === who) s.by = null; return;                                       // (and puts it down)
    case 'pick': s.by = who; s.p = num(m.p, 0, N - 1) | 0; s.sh = null; s.n++; return;
    case 'mix': s.by = who; if (s.sh && !m.per) { s.p = shown(s, t).p; s.sh = null; } else s.sh = { t, p: shown(s, t).p, s: Math.floor(t * 1000) % 1e6 + s.n, per: num(m.per, 6, 3600, WALL.PER) }; s.n++; return;   // (pressed again: it stays with this one)
    case 'tv': if (!ID.test(m.v)) return; s.by = who; s.n++; s.bad = null; s.tv = { v: m.v, n: s.n, by: who, on: 1, t, t0: null, a: num(m.a, 0, 86400), d: 0, live: 0 }; return;
    case 'off': s.by = who; s.tv = null; return;
  }
  if (!V || (m.n != null && m.n !== V.n)) return;
  switch (m.k) {
    case 'go': if (V.t0 == null) { V.t0 = t; V.a = num(m.a, 0, 86400 * 3, V.a); } return;                // (the first page that has it running: from here it is everybody's clock)
    case 'len': V.d = num(m.d, 0, 86400 * 3); V.live = m.live ? 1 : 0; return;
    case 'pause': if (V.on) { V.a = m.a != null ? num(m.a, 0, 86400 * 3) : where(V, t); V.on = 0; V.t0 = null; } if (m.by !== 0) s.by = who; return;
    case 'play': if (!V.on) { V.on = 1; V.t0 = t; } if (m.by !== 0) s.by = who; return;
    case 'seek': { let a = m.d != null ? where(V, t) + num(m.d, -3600, 3600) : num(m.a, 0, 86400 * 3); if (V.live) return; a = Math.max(0, V.d ? Math.min(a, V.d - 1) : a); V.a = a; if (V.on) V.t0 = t; if (m.by !== 0) s.by = who; return; }
    case 'end': s.tv = null; return;
    case 'bad': if (who === V.by) { s.bad = { e: num(m.e, 0, 999), t }; s.tv = null; } return;
  }
}
// an address, any way it is usually written: { v: the film's id, a: where it is to begin } or null
export function link(text) {
  const s = String(text || '').trim(); if (ID.test(s)) return { v: s, a: 0 }; let u; try { u = new URL(/^[a-z]+:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null; const h = u.hostname.toLowerCase().replace(/^(www|m|music|gaming)\./, ''), p = u.pathname.split('/').filter(Boolean); let v = null;
  if (h === 'youtu.be') v = p[0]; else if (h === 'youtube.com' || h === 'youtube-nocookie.com') v = p[0] === 'watch' || !p[0] ? u.searchParams.get('v') : /^(live|shorts|embed|v|e)$/.test(p[0]) ? p[1] : null; if (!ID.test(v || '')) return null;
  const q = u.searchParams.get('t') || u.searchParams.get('start') || (/(?:^|[#&])t=([\dhms]+)/.exec(u.hash) || [])[1] || '', m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(q); return { v, a: m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0 };
}
