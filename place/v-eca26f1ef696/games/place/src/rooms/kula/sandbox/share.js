// WHAT EVERYBODY SHARES, and the rule (pure). S is null as long as nobody has touched anything: then trip.js says where the planets are, and it costs nothing. From the first change on:
// { z: which one this is, c: { n, t, r, w } the clock, b: a packed World at tick b.n, e: [the changes since], q: how many there have been }. A page works out the rest (run.js).
// Now and then a page hands in the World as it stands (`mark`): the start moves up, the old changes go. So whoever comes late has CAP ticks to catch up on at most, and with nobody there it stands still.
import { World, HZ, GRID, MOST, RINGS, WAVES, MASS, SPEED } from './world.js';
export const CAP = GRID * 8, WAKE = 2, RATES = [0, 0.25, 0.5, 1, 2, 4, 8, 16], FASTEST = 16, KEEP = 240;    // WAKE: s in which it all begins to move; KEEP: so many changes between two marks
const fin = Number.isFinite, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), str = (v) => typeof v === 'string' && v.length > 0 && v.length <= 12;
const raw = (c, t) => { const d = Math.max(0, t - c.t); return c.n + (c.w ? (d < c.w ? d * d / (2 * c.w) : d - c.w / 2) : d) * HZ * c.r; };
export const tickAt = (S, t) => Math.min(raw(S.c, t), S.b.n + CAP);
const vec = (v, most) => { if (!Array.isArray(v) || v.length !== 3 || !v.every(fin)) return null; const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), k = l > most ? most / l : 1; return v.map((q) => Math.round(q * k * 1e4) / 1e4 + 0); };
// a change, checked and made small, or null
function read(m) {
  const id = str(m.id) ? m.id : null;
  if (m.k === 'mass') return id && fin(m.x) && m.x > 0 ? { k: 'mass', id, x: clamp(m.x, 1e-4, 1e5) } : null;                   // so many times what it weighed by itself
  if (m.k === 'way') return id && fin(m.r) ? { k: 'way', id, r: clamp(m.r, 0.2, 20) } : null;                                  // round its star at this distance (m)
  if (m.k === 'throw') { const p = m.p ? vec(m.p, 30) : null, v = m.v ? vec(m.v, SPEED) : null; return id && (p || v) ? { k: 'throw', id, p, v } : null; }
  if (m.k === 'set') { const p = vec(m.p, 30); return id && p ? { k: 'set', id, p } : null; }                                   // put down there, to go round from it
  if (m.k === 'blow' || m.k === 'gone') return id ? { k: m.k, id } : null;
  if (m.k === 'put') { const p = vec(m.p, 30); return p && ['planet', 'star', 'hole'].includes(m.what) ? { k: 'put', what: m.what, p, v: m.v ? vec(m.v, SPEED) : null, m: fin(m.m) && m.m > 0 ? clamp(m.m, ...MASS) : 0 } : null; }
  return null;
}
const nums = (a, from, to) => a.slice(from, to).every(fin);
const whole = (P) => P && typeof P === 'object' && fin(P.n) && P.n % GRID === 0 && fin(P.s) && fin(P.c) && [[P.b, MOST], [P.d, RINGS], [P.w, WAVES]].every(([a, n]) => Array.isArray(a) && a.length <= n && a.every(Array.isArray))
  && P.b.every((a) => str(a[0]) && ['s', 'p', 'c', 'm', 'h', 'n'].includes(a[1]) && a.length >= 17 && a.length <= 19 && nums(a, 2, 14) && nums(a, 15, 17) && a[8] > 0 && a[9] > 0 && (a[14] === 0 || str(a[14])) && a.slice(17).every((c) => Array.isArray(c) && c.length === 5 && c.every(fin)))
  && P.d.every((a) => ['ring', 'disc', 'burst'].includes(a[0]) && (a[1] === 0 || str(a[1])) && a.length === (a[1] ? 12 : 18) && nums(a, 2)) && P.w.every((a) => ['nova', 'flash', 'ripple'].includes(a[0]) && a.length === 6 && nums(a, 1))
  && (P.o == null || (Array.isArray(P.o) && P.o.length <= 8 && P.o.every((a) => Array.isArray(a) && a.length === 4 && str(a[0]) && nums(a, 1))));

// THE RULE: what comes back is the new S (the same object, changed, or null). t: the house's time the act was stamped with
export function rule(S, m, who, t) {
  if (!m || typeof m !== 'object' || !fin(t)) return S;
  if (S && m.z && m.z !== S.z) return S;                                // (meant for one that is no more: somebody has put it all back meanwhile)
  if (m.k === 'reset') return S && m.z === S.z ? null : S;
  if (!S) { if (m.z || !fin(m.day) || !fin(m.moon) || (m.k !== 'open' && m.k !== 'rate' && !read(m))) return S; const z = Math.max(1, Math.floor(Math.abs(t) * 1000)); S = { z, c: { n: 0, t, r: 1, w: WAKE }, b: World.open(m.day, m.moon, z % 2147483646 + 1).pack(), e: [], q: 0 }; }
  if (raw(S.c, t) > S.b.n + CAP) S.c = { n: S.b.n + CAP, t, r: S.c.r, w: 0 };   // (it stood still: it goes on from there)
  if (m.k === 'rate') { if (fin(m.r) && m.r >= 0) S.c = { n: tickAt(S, t), t, r: Math.min(FASTEST, Math.round(m.r * 1000) / 1000), w: 0 }; return S; }
  if (m.k === 'mark') { if (m.z === S.z && whole(m.b) && m.b.n > S.b.n && m.b.n <= tickAt(S, t) && fin(m.q) && !S.e.some((e) => e.n < m.b.n && e.q > m.q)) { S.b = m.b; S.e = S.e.filter((e) => e.n >= m.b.n); } return S; }
  const e = read(m); if (!e || S.e.length >= KEEP) return S;
  const last = S.e[S.e.length - 1]; e.q = ++S.q; e.n = Math.max(Math.floor(tickAt(S, t)) + 1, S.b.n, last ? last.n : 0); S.e.push(e); if (S.c.r === 0) S.c = { n: e.n + 1, t, r: 0, w: 0 };   // (time stands: what he does still happens, a hair of a second goes by for it)
  return S;
}
// what the first change has to bring along (the day and the Moon's angle, as build.js gives them to bodiesAt)
export const opening = (day, drift) => ({ day: Math.round(day * 1e4) / 1e4, moon: Math.round(((0.45 + drift * 2 * Math.PI / 90) / (2 * Math.PI) % 1) * 1e5) / 1e5 });
