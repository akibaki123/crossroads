// The picture of an uneven room (uneven.js): floor and ceiling over its strips, the wall along its outline with the doors cut out, a dado, a rail, a skirting board. The very numbers that stop him.
import * as THREE from 'three';
import { walls } from './uneven.js';
import { closed } from '../plan.js';
export const quad = (p, a, b, c, d, n, mat, color, fine = 0.28, uv = null) => { // a b c d round, seen from the side n points to; uv: where a and c lie on the wallpaper (metres)
  const len = (q, w) => Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2]), nu = Math.max(1, Math.round(len(a, b) / fine)), nv = Math.max(1, Math.round(len(a, d) / fine)), P = [], N = [], T = [], I = [], na = Array.isArray(n[0]) ? n : [n, n];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; for (let k = 0; k < 3; k++) { P.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); N.push(na[0][k] * (1 - u) + na[1][k] * u); } T.push(uv ? uv[0] + (uv[2] - uv[0]) * u : 0, uv ? uv[1] + (uv[3] - uv[1]) * v : 0); }
  const e1 = [0, 1, 2].map((k) => b[k] - a[k]), e2 = [0, 1, 2].map((k) => d[k] - a[k]), m = na[0], f = (e1[1] * e2[2] - e1[2] * e2[1]) * m[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * m[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * m[2] > 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, w = q + 1, s = q + nu + 1, t = s + 1; if (f) I.push(q, w, t, q, t, s); else I.push(q, t, w, q, s, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); p.add(g, { mat, color, ...(uv ? { uv: 'own' } : { world: true }) });
};
// o: { floor, wall, dado: [mat, color, height], ceil, rail, skirt, cheek, of(w): other stuff for one piece of the wall ({ wall, dado, off: how far before the line, u: where its wallpaper begins, back: it runs the other way, v: the height of its 0 }) }. In the room's own metres
export function uneven(p, r, pts, doors, o) {
  const H = r.height, L = walls(pts, doors);
  for (const f of r.S.floor) { const [x0, z0, x1, z1] = f.r; quad(p, [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0], ...o.floor); quad(p, [x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0], ...o.ceil, 0.5); }
  // round a bend the light goes softly: at a corner that isn't one both pieces share its normal
  const soft = (a, b) => { const k = a[0] * b[0] + a[1] * b[1]; if (k < 0.86) return [a[0], 0, a[1]]; const x = a[0] + b[0], z = a[1] + b[1], m = Math.hypot(x, z); return [x / m, 0, z / m]; };
  L.forEach((w, i) => {
    const s = { ...o, ...(o.of ? o.of(w) : null) }, A = L[(i + L.length - 1) % L.length].n, B = L[(i + 1) % L.length].n, n = [w.n[0], 0, w.n[1]], N = [soft(w.n, A), soft(w.n, B)], off = s.off || 0, len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), pt = (q, y, m) => [q[0] + m[0] * off, y, q[1] + m[2] * off], u0 = s.u ?? w.l, u1 = u0 + (s.back ? -len : len), face = (y0, y1, m) => quad(p, pt(w.a, y0, N[0]), pt(w.b, y0, N[1]), pt(w.b, y1, N[1]), pt(w.a, y1, N[0]), N, m[0], m[1], undefined, [u0, y0 - (s.v || 0), u1, y1 - (s.v || 0)]);
    const d = w.door && r.doors[w.door.name || Object.keys(doors).find((k) => doors[k] === w.door)];
    if (d && !closed(d) && !d.hidden) { // over the door, and its cheeks half way through the wall
      face(d.h, H, s.wall); const q = (v, y, e) => [v[0] - n[0] * 0.1 * e, y, v[1] - n[2] * 0.1 * e], t = [(w.b[0] - w.a[0]) / len, 0, (w.b[1] - w.a[1]) / len], cm = s.cheek || s.wall; quad(p, q(w.a, 0, 0), q(w.a, 0, 1), q(w.a, d.h, 1), q(w.a, d.h, 0), t, ...cm); quad(p, q(w.b, 0, 0), q(w.b, 0, 1), q(w.b, d.h, 1), q(w.b, d.h, 0), t.map((v) => -v), ...cm); quad(p, q(w.a, d.h, 0), q(w.b, d.h, 0), q(w.b, d.h, 1), q(w.a, d.h, 1), [0, -1, 0], ...cm); quad(p, q(w.a, 0, 0), q(w.b, 0, 0), q(w.b, 0, 1), q(w.a, 0, 1), [0, 1, 0], ...s.floor); return; }
    const dh = s.dado ? s.dado[2] : 0; if (dh) face(0, dh, s.dado); face(dh, H, s.wall);
    const ry = Math.atan2(n[0], n[2]), mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[1] + w.b[1]) / 2, bar = (y, h, t, color, mat) => p.box(len + 0.006, h, t, { x: mx + n[0] * t / 2, y, z: mz + n[2] * t / 2, ry, color, mat, fine: 0.5 }); if (s.rail) bar(s.railY || dh, 0.045, 0.022, s.rail, 'wood'); if (s.skirt) bar(0.045, 0.09, 0.02, s.skirt, 'paint');
  });
}
