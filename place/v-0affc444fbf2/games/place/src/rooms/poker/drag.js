// Where the bouncer and whoever he drags out are, by the clock alone (pure; scene.js draws it, main.js haul moves the one who is dragged).
import { chairOf } from './lay.js';
const GRAB = 0.45, BEHIND = 0.62, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
class Way { constructor(P) { this.P = P; this.L = [0]; P.forEach((q, i) => { if (i) this.L.push(this.L[i - 1] + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1])); }); this.len = this.L[P.length - 1]; } at(s) { s = clamp(s, 0, this.len); let i = 1; while (i < this.P.length - 1 && this.L[i] < s) i++; const a = this.P[i - 1], b = this.P[i], u = (s - this.L[i - 1]) / Math.max(1e-6, this.L[i] - this.L[i - 1]); return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dir: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } }
// L: how the room stands (lay.js); D: { b, s, t0 } -> where both are at t, in the room's metres (pure). m: him { x z yaw, hand }, c: who he drags { x z yaw, drop } or null while nobody has touched him yet
export function track(L, D, t) {
  const c = chairOf(L, D.b, D.s), [bx, bz] = L.behind(c, BEHIND), DROP = L.drop, POST = L.post, W = L.way(D.b, D.s, [bx, bz]), inn = new Way([POST.slice(0, 2), ...(L.come ? L.come(D.b, D.s, W) : W.slice().reverse()), [bx, bz]]), outw = new Way([[c.x, c.z], [bx, bz], ...W, DROP, L.beyond]);
  const T1 = clamp(inn.len / 3.3, 1.2, L.most[0]), T2 = T1 + GRAB, stop = outw.len - 0.9, T3 = T2 + clamp(stop / 2.1, 2.2, L.most[1]), T4 = T3 + 0.9, T5 = T4 + 2.8, u = t - D.t0; if (u < 0 || u > T5) return null;
  const e0 = outw.at(stop + BEHIND + 0.1), home = new Way([[e0.x, e0.z], ...L.home, POST.slice(0, 2)]);   // (round the one on the floor, not through him)
  if (u < T1) { const q = inn.at(inn.len * u / T1); return { m: { ...q, yaw: q.dir }, c: null }; }
  if (u < T2) return { m: { x: bx, z: bz, yaw: c.yaw, hand: clamp((u - T1) / 0.2, 0, 1) }, c: null };
  if (u < T3) { const e = (u - T2) / (T3 - T2), r = stop * (e * 0.85 + e * e * 0.15), q = outw.at(r), h = outw.at(r + BEHIND + 0.1), dx = h.x - q.x, dz = h.z - q.z, a = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : q.dir; return { m: { x: h.x, z: h.z, yaw: r < 0.5 ? c.yaw : a, hand: 1 }, c: { x: q.x, z: q.z, yaw: wrap(a + Math.PI) } }; }
  if (u < T4) { const h = outw.at(stop + BEHIND + 0.1); return { m: { x: h.x, z: h.z, yaw: h.dir + Math.PI, hand: 0 }, c: { x: DROP[0], z: DROP[1], yaw: h.dir + Math.PI, drop: true } }; }
  const q = home.at(home.len * (u - T4) / (T5 - T4)); return { m: { ...q, yaw: q.dir }, c: null, back: 1 };
}
