// The models: every thing on every table, built from a few coloured solids into one mesh each.
import * as T from 'three';
import { HT, RD } from './sim.js';
const K = 0.01;
export const CLASS = ['#ffd21f', '#ff8416', '#ff2f63', '#7a3cff', '#19d3ff']; // the base says how big it is: small, medium, big, giant, colossus
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, color, x = 0, y = 0, z = 0, o = {}) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    g = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m); if (o.flat) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, c = new T.Color(color), k = new T.Color();
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      const a = o.glow ? o.glow : 0.62 + 0.38 * Math.min(1, P.getY(i) / 0.7); k.copy(c).multiplyScalar(a); this.c.push(k.r, k.g, k.b); // darker towards the ground
    }
    g.dispose(); return this;
  }
  box(w, h, d, c, x = 0, y = 0, z = 0, o) { return this.add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, o); }
  cyl(r1, r0, h, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new T.CylinderGeometry(r1, r0, h, o.n || 18, 1), c, x, y + h / 2, z, o); }
  ball(r, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new T.SphereGeometry(r, o.n || 20, o.m || 14), c, x, y, z, o); }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
}
const pick = (a, v) => a[v % a.length];
const HUES = ['#ff5a3c', '#ffc42e', '#1fb5a3', '#3d7bff', '#ff7fb6', '#8f5bff', '#f5ecd8', '#5ec24a'];

function tower(b, w, d, h, col, trim, win, o = {}) { // a building with rows of windows
  b.box(w, h, d, col, 0, 0.06); const nx = o.nx || Math.max(2, Math.round(w / 0.24)), ny = Math.max(2, Math.round(h / 0.34)), lit = o.lit || '#ffe9a8';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = -w / 2 + (i + 0.5) * w / nx, y = 0.06 + (j + 0.28) * h / ny, s = (i * 7 + j * 5 + nx) % 6 === 0 ? lit : win, ww = w / nx * 0.56, wh = h / ny * 0.52;
    b.box(ww, wh, 0.02, s, x, y, d / 2 + 0.004); b.box(ww, wh, 0.02, s, x, y, -d / 2 - 0.004); b.box(0.02, wh, ww * d / w, s, w / 2 + 0.004, y, x * d / w); b.box(0.02, wh, ww * d / w, s, -w / 2 - 0.004, y, x * d / w);
  }
  b.box(w * 1.1, 0.09, d * 1.1, trim, 0, h + 0.05);
}
const M = {
  tin: [
    (b, h, r, v) => { const c = pick(['#fff4dc', '#fff4dc', '#ff5a3c', '#1fb5a3'], v), p = c === '#fff4dc' ? '#20304a' : '#fff4dc'; b.box(r * 2.3, h, r * 1.05, c, 0, 0.04); b.box(r * 1.9, 0.025, r * 1.12, p, 0, h * 0.5);
      for (const [x, y] of [[-0.09, 0.2], [0.09, 0.32], [-0.09, 0.68], [0.09, 0.8], [0, 0.26]].slice(0, 3 + v % 3)) for (const z of [1, -1]) b.add(new T.CylinderGeometry(0.035, 0.035, 0.02, 10), p, x, h * y, z * r * 0.54, { rx: Math.PI / 2 }); return [c, p, c]; },
    (b, h, r, v) => { const c = pick(['#ff4a34', '#1fa8c9', '#ffb81f'], v); b.add(new T.LatheGeometry([[0, 0], [r * 0.72, 0], [r * 1.05, h * 0.26], [r * 0.95, h * 0.42], [r * 0.45, h * 0.68], [r * 0.5, h * 0.82], [r * 0.42, h * 0.95], [0, h]].map((p) => new T.Vector2(...p)), 20), '#fff6e6', 0, 0.04); b.cyl(r * 0.53, r * 0.6, h * 0.07, c, 0, h * 0.62); b.cyl(r * 1.0, r * 1.07, h * 0.1, c, 0, h * 0.31); return ['#fff6e6', c, '#fff6e6']; },
    (b, h, r) => { for (let i = 0; i < 6; i++) b.cyl(r * (0.86 - i * 0.07), r * (0.93 - i * 0.07), h * 0.125, i % 2 ? '#fff4dc' : '#ff4a34', 0, 0.05 + i * h * 0.125); b.cyl(r * 0.8, r * 0.8, 0.06, '#1b4f72', 0, h * 0.77); b.cyl(r * 0.4, r * 0.4, h * 0.12, '#ffe884', 0, h * 0.79, 0, { glow: 1.25 }); b.cyl(0, r * 0.62, h * 0.12, '#1b4f72', 0, h * 0.9); return ['#ff4a34', '#fff4dc', '#1b4f72']; },
    (b, h, r) => { b.add(new T.LatheGeometry([[0, 0.3], [r * 0.6, 0.3], [r * 0.95, h * 0.3], [r * 0.98, h * 0.5], [r * 0.72, h * 0.76], [r * 0.3, h * 0.93], [0, h]].map((p) => new T.Vector2(...p)), 24), '#19b3b0'); b.cyl(r * 0.99, r * 1.0, h * 0.07, '#ffd21f', 0, h * 0.4); b.cyl(r * 0.36, r * 0.76, h * 0.16, '#ff3d3d', 0, h * 0.75); b.cyl(0, r * 0.37, h * 0.1, '#fff4dc', 0, h * 0.905);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; b.box(0.1, h * 0.3, r * 0.75, '#ff3d3d', Math.sin(a) * r * 0.95, 0.03, Math.cos(a) * r * 0.95, { ry: a }); } for (const z of [1, -1]) { b.add(new T.CylinderGeometry(r * 0.42, r * 0.42, 0.12, 20), '#fff4dc', 0, h * 0.58, z * r * 0.82, { rx: Math.PI / 2 }); b.add(new T.CylinderGeometry(r * 0.3, r * 0.3, 0.16, 20), '#20304a', 0, h * 0.58, z * r * 0.83, { rx: Math.PI / 2 }); } return ['#19b3b0', '#ff3d3d', '#ffd21f']; },
  ],
  desk: [
    (b, h, r, v) => { const c = pick(HUES.slice(0, 6), v); if (v % 3 === 0) { b.cyl(r * 0.9, r * 0.9, h * 0.72, '#2b2f3a', 0, 0.04); b.cyl(r * 0.92, r * 0.92, h * 0.22, '#ff9b2e', 0, h * 0.72); b.cyl(r * 0.4, r * 0.4, h * 0.08, '#dfe6ee', 0, h * 0.94); return ['#2b2f3a', '#ff9b2e', '#2b2f3a']; }
      b.cyl(r * 0.85, r * 0.85, h * 0.74, c, 0, 0.04, 0, { n: 12 }); b.cyl(r * 0.88, r * 0.88, h * 0.05, '#20242e', 0, h * 0.18); b.cyl(r * 0.88, r * 0.88, h * 0.05, '#20242e', 0, h * 0.66); b.cyl(r * 0.18, r * 0.72, h * 0.22, c, 0, h * 0.77); return [c, c, '#20242e']; },
    (b, h, r, v) => { const c = pick(['#ffffff', '#ffd21f', '#46c46a'], v), k = pick(['#ff5a3c', '#ff5a3c', '#f5ecd8'], v); b.cyl(r * 0.92, r * 0.96, h * 0.62, c, 0, 0.04); b.cyl(r * 0.98, r * 0.98, h * 0.26, k, 0, h * 0.2); b.cyl(r * 0.34, r * 0.9, h * 0.13, c, 0, h * 0.66); b.cyl(r * 0.12, r * 0.32, h * 0.2, k, 0, h * 0.79); return [c, k, c]; },
    (b, h, r, v) => { if (v % 2) { const c = pick(['#e84855', '#2d9cdb', '#f2a63b'], v); b.cyl(r * 0.95, r * 0.9, h * 0.8, c, 0, 0.04, 0, { n: 24 }); b.cyl(r * 0.97, r * 0.96, h * 0.09, '#f6f1e4', 0, h * 0.42); b.cyl(r * 0.7, r * 0.96, h * 0.05, '#cfd6de', 0, h * 0.82); b.cyl(r * 0.72, r * 0.72, h * 0.12, '#2b2f3a', 0, h * 0.87); return [c, '#f6f1e4', '#cfd6de']; }
      const cs = ['#3d7bff', '#ffc42e', '#ff5a3c']; for (let i = 0; i < 3; i++) { const t = r * 0.62, c = cs[(i + (v >> 1)) % 3], x = (i - 1) * t, hh = h * [0.96, 0.9, 1][i]; b.box(t * 0.94, hh, r * 1.7, c, x, 0.04); b.box(t * 0.72, hh * 0.96, 0.04, '#fff6e0', x, 0.06, -r * 0.84); b.box(t * 0.96, 0.08, r * 1.72, '#fff6e0', x, hh * 0.8); } return cs; },
    (b, h, r, v) => { const cs = v % 2 ? ['#ff5a3c', '#1fb5a3', '#ffc42e', '#3d7bff', '#ff7fb6', '#8f5bff', '#f5ecd8', '#5ec24a', '#ff8a3c'] : ['#3d7bff', '#ff7fb6', '#ffc42e', '#1fb5a3', '#ff5a3c', '#f5ecd8', '#8f5bff', '#ff8a3c', '#5ec24a'];
      const n = 9; for (let i = 0; i < n; i++) { const t = h / n, w = r * (1.9 - (i % 3) * 0.16), a = Math.sin(i * 2.4) * 0.22, x = Math.sin(i * 1.7) * 0.05; b.box(w, t * 0.9, w * 0.78, cs[i], x, 0.04 + i * t, 0, { ry: a }); b.box(w * 0.95, t * 0.62, w * 0.8, '#fff6e0', x + 0.03, 0.04 + (i + 0.14) * t, 0, { ry: a }); } return cs.slice(0, 3); },
  ],
  city: [
    (b, h, r, v) => { if (v % 3 === 0) { b.cyl(0.035, 0.045, h * 0.5, '#7a4a2b', 0, 0.03, 0, { n: 7 }); for (let i = 0; i < 3; i++) b.cyl(0, r * (1.35 - i * 0.28), h * 0.34, i % 2 ? '#3fae4f' : '#2f9446', 0, h * (0.28 + i * 0.2), 0, { n: 8 }); return ['#2f9446', '#3fae4f', '#7a4a2b']; }
      if (v % 3 === 1) { b.box(r * 1.7, h * 0.88, r * 1.7, '#e2332f', 0, 0.04); for (const z of [1, -1]) { b.box(r * 1.2, h * 0.56, 0.02, '#bfe9ff', 0, h * 0.2, z * r * 0.86); b.box(0.02, h * 0.56, r * 1.2, '#bfe9ff', z * r * 0.86, h * 0.2); } b.box(r * 1.9, h * 0.1, r * 1.9, '#fff1d8', 0, h * 0.86); return ['#e2332f', '#bfe9ff', '#fff1d8']; }
      b.cyl(0.03, 0.05, h, '#2c5f6e', 0, 0.02, 0, { n: 8 }); b.box(r * 2, 0.05, 0.08, '#2c5f6e', 0, h * 0.9); for (const s of [-1, 1]) b.ball(0.08, '#fff3b0', s * r * 0.9, h * 0.86, 0, { glow: 1.4, n: 10, m: 8 }); return ['#2c5f6e', '#fff3b0', '#2c5f6e']; },
    (b, h, r, v) => { const c = pick(['#ffd9a0', '#9fdcd4', '#ffb3c1', '#fff1d8'], v), k = pick(['#d8472f', '#3b6ea8', '#8a4b2f'], v), w = r * 1.85, hh = h * 0.62; b.box(w, hh, w, c, 0, 0.04); b.add(new T.CylinderGeometry(0, w * 0.8, h * 0.36, 4), k, 0, hh + 0.04 + h * 0.18, 0, { ry: Math.PI / 4, flat: true }); b.box(0.1, h * 0.3, 0.1, '#8a4b2f', w * 0.25, hh + h * 0.06, 0);
      for (const z of [1, -1]) { b.box(w * 0.24, hh * 0.5, 0.03, k, 0, 0.04, z * w / 2); for (const x of [-0.3, 0.3]) { b.box(w * 0.2, hh * 0.24, 0.03, '#39527a', w * x, hh * 0.58, z * w / 2); b.box(0.03, hh * 0.24, w * 0.2, '#39527a', z * w / 2, hh * 0.58, w * x); } } return [c, k, c]; },
    (b, h, r, v) => { const c = pick(['#ff7d4d', '#2fb8a6', '#ffc83a', '#ff8fbd'], v), t = pick(['#fff1d8', '#fff1d8', '#7c4a2d'], v); tower(b, r * 1.7, r * 1.7, h * 0.9, c, t, '#274060'); b.box(r * 0.6, h * 0.07, r * 0.5, t, -r * 0.3, h * 0.92); b.cyl(0.06, 0.06, h * 0.06, '#7c4a2d', r * 0.4, h * 0.93, r * 0.3); return [c, t, '#274060']; },
    (b, h, r, v) => { const c = pick(['#4b7dff', '#ff5f45', '#7d5bff', '#17a7a0'], v), t = '#fff1d8', w = r * 1.75; tower(b, w, w, h * 0.62, c, t, '#1f3358', { nx: 5 });
      const u = new Build(); tower(u, w * 0.7, w * 0.7, h * 0.24, c, t, '#1f3358', { nx: 4 }); const g = u.done(); const off = h * 0.63; for (let i = 0; i < u.p.length; i += 3) { b.p.push(u.p[i], u.p[i + 1] + off, u.p[i + 2]); b.n.push(u.n[i], u.n[i + 1], u.n[i + 2]); const k = 1 / (0.62 + 0.38 * Math.min(1, u.p[i + 1] / 0.7)); b.c.push(u.c[i] * k, u.c[i + 1] * k, u.c[i + 2] * k); } g.dispose();
      b.cyl(0.02, 0.09, h * 0.12, '#e8edf5', 0, h * 0.89, 0, { n: 8 }); b.ball(0.06, '#ff3b3b', 0, h * 1.01, 0, { glow: 1.6, n: 8, m: 6 }); return [c, t, '#1f3358']; },
  ],
  space: [
    (b, h, r, v) => { const c = pick(['#d9d4c8', '#ff9a62', '#7fd8ff', '#c9a4ff'], v); stand(b, h - r * 2.3, r); b.ball(r * 1.25, c, 0, h - r * 1.25, 0, { flat: v % 2 === 0, n: 10, m: 7 }); return [c, '#e8b64c', c]; },
    (b, h, r, v) => { const c = pick(['#e2583a', '#4fc3a1', '#f3c969'], v), k = pick(['#a63a26', '#2c7fb8', '#d98b3a'], v); stand(b, h - r * 2.7, r); b.ball(r * 1.45, c, 0, h - r * 1.45); for (let i = 0; i < 5; i++) { const a = i * 2.4 + v, e = Math.sin(i * 1.9) * 0.7; b.ball(r * 0.52, k, Math.cos(a) * Math.cos(e) * r * 1.06, h - r * 1.45 + Math.sin(e) * r * 1.06, Math.sin(a) * Math.cos(e) * r * 1.06, { n: 10, m: 8 }); } return [c, k, '#e8b64c']; },
    (b, h, r, v) => { const c = pick(['#f2b45c', '#5f8dff', '#ff8fb8'], v), k = pick(['#fff0c9', '#c7e0ff', '#fff0c9'], v), y = h - r * 1.7; stand(b, h - r * 2.9, r); b.ball(r * 1.25, c, 0, y); for (const t of [-0.35, 0.1, 0.5]) b.cyl(r * 1.27 * Math.sqrt(1 - t * t) * 0.99, r * 1.27 * Math.sqrt(1 - t * t) * 1.0, r * 0.16, k, 0, y + r * 1.25 * t); b.add(new T.TorusGeometry(r * 1.95, r * 0.22, 6, 40), k, 0, y, 0, { rx: Math.PI / 2 + 0.35, sz: 0.25 }); return [c, k, '#e8b64c']; },
    (b, h, r, v) => { const pal = pick([['#ff7a3d', '#ffd08a', '#c9402b'], ['#3f6bff', '#8fe3ff', '#2a3fb0'], ['#b04dff', '#ffa8e6', '#6a2bc2'], ['#22b88a', '#d8ffb8', '#127a68']], v), R0 = r * 1.75, y = h - R0; stand(b, h - R0 * 2, r); b.ball(R0, pal[0], 0, y, 0, { n: 32, m: 22 }); for (const [t, k, w] of [[-0.62, 1, 0.1], [-0.3, 2, 0.12], [0.02, 1, 0.18], [0.36, 2, 0.1], [0.66, 1, 0.09]]) { const q = R0 * Math.sqrt(1 - t * t) * 1.006; b.cyl(q * 0.985, q, R0 * w, pal[k], 0, y + R0 * t, 0, { n: 32 }); } b.ball(R0 * 0.24, pal[2], R0 * 0.5, y - R0 * 0.22, R0 * 0.8, { sx: 1.4, sz: 0.5, n: 14 }); return pal; },
  ],
};
function stand(b, h, r) { b.cyl(r * 0.16, r * 0.2, Math.max(0.1, h), '#e8b64c', 0, 0.04, 0, { n: 10 }); b.cyl(r * 0.3, r * 0.8, 0.12, '#c98f2d', 0, 0.04); b.ball(r * 0.26, '#ffe09a', 0, h * 0.55, 0, { n: 10, m: 8 }); }
const ROLL = { // stands on its edge like a coin or a ball, so it can be seen that it will roll
  desk: (b, r, v, c) => { if (c) { b.add(new T.CylinderGeometry(r, r, r * 1.9, 24), pick(['#ff5a3c', '#1fb5a3'], v), 0, r, 0, { rz: Math.PI / 2 }); for (const s of [-1, 1]) b.add(new T.CylinderGeometry(r * 0.82, r * 1.0, 0.05, 24), '#dfe6ee', s * r * 0.97, r, 0, { rz: -s * Math.PI / 2 }); b.add(new T.CylinderGeometry(r * 1.01, r * 1.01, r * 0.5, 24), '#fff6e0', 0, r, 0, { rz: Math.PI / 2 }); return ['#ff5a3c', '#dfe6ee', '#fff6e0']; } b.ball(r, '#ff8f1f', 0, r); b.cyl(0.03, 0.03, 0.08, '#3f8f3a', 0, r * 2 - 0.03); return ['#ff8f1f', '#ffb84d', '#ff8f1f']; },
  city: (b, r, v, c) => { b.add(new T.TorusGeometry(r * 0.68, r * 0.36, 12, 26), c ? '#ff8fc4' : '#2b2f3a', 0, r, 0, { ry: Math.PI / 2 }); if (c) for (let i = 0; i < 12; i++) { const a = i * 0.52; for (const s of [-1, 1]) b.box(0.035, 0.07, 0.035, HUES[i % 6], s * r * 0.33, r + Math.sin(a) * r * 0.68, Math.cos(a) * r * 0.68, { rx: a }); } else b.add(new T.CylinderGeometry(r * 0.45, r * 0.45, r * 0.4, 14), '#d5dbe4', 0, r, 0, { rz: Math.PI / 2 }); return c ? ['#ff8fc4', '#ffd9a0', '#ff8fc4'] : ['#2b2f3a', '#d5dbe4', '#2b2f3a']; },
  space: (b, r, v, c) => { b.add(new T.IcosahedronGeometry(r, 1), c ? '#a9886b' : '#cfd6e6', 0, r, 0, { flat: true }); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.ball(r * 0.24, c ? '#7a5c45' : '#95a0b8', Math.cos(a) * r * 0.85, r + Math.sin(i * 2.1) * r * 0.5, Math.sin(a) * r * 0.85, { n: 7, m: 5 }); } return ['#a9886b', '#7a5c45', '#cfd6e6']; },
};
const BLAST = {
  desk: (b, h, r) => { const R0 = r * 1.5; b.ball(R0, '#2a2f45', 0, R0 + 0.05, 0, { n: 26, m: 18 }); b.cyl(r * 0.5, r * 0.55, 0.14, '#8b93ad', 0, R0 * 2 - 0.02); b.cyl(0.03, 0.03, h * 0.28, '#f2e2c0', 0.03, R0 * 2 + 0.1, 0, { rz: -0.35, n: 8 }); b.ball(0.11, '#ffb02e', 0.12, R0 * 2 + 0.12 + h * 0.27, 0, { glow: 2.6, n: 10, m: 8 }); for (const z of [1, -1]) b.add(new T.CylinderGeometry(R0 * 0.42, R0 * 0.42, 0.05, 5), '#ff3b30', 0, R0 + 0.08, z * R0 * 0.93, { rx: Math.PI / 2 }); return ['#2a2f45', '#ffb02e', '#ff3b30']; },
  city: (b, h, r) => { b.cyl(r * 0.95, r * 0.95, h * 0.62, '#ff2b2b', 0, 0.1); b.ball(r * 0.95, '#ff2b2b', 0, 0.1 + h * 0.62, 0, { sy: 0.45 }); b.cyl(r * 0.98, r * 0.98, h * 0.09, '#fff1d8', 0, h * 0.2); b.cyl(r * 0.98, r * 0.98, h * 0.09, '#2b2f3a', 0, h * 0.36); b.cyl(r * 0.98, r * 0.98, h * 0.09, '#fff1d8', 0, h * 0.52); b.cyl(0.05, 0.05, h * 0.12, '#ffd21f', 0, h * 0.82); return ['#ff2b2b', '#fff1d8', '#ffb02e']; },
  space: (b, h, r) => { stand(b, h - r * 2.6, r); b.ball(r * 1.35, '#ffd23a', 0, h - r * 1.35, 0, { glow: 2.6 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, e = Math.asin(1 - 2 * (i + 0.5) / 14); b.add(new T.ConeGeometry(r * 0.24, r * 0.7, 5), '#ff9a1f', Math.cos(a) * Math.cos(e) * r * 1.55, h - r * 1.35 + Math.sin(e) * r * 1.55, Math.sin(a) * Math.cos(e) * r * 1.55, { glow: 2, rx: Math.PI / 2 - e, ry: 0, rz: 0 }); } return ['#ffd23a', '#ff9a1f', '#fff0a0']; },
};
const cache = new Map();
export function model(id, c, kind, v) { // -> { geo, pal }
  v = v % 6; const key = `${id}/${c}/${kind}/${v}`; let m = cache.get(key); if (m) return m;
  const b = new Build(), h = HT[c] * K, r = RD[c] * K; let pal;
  if (kind === 'roll' && ROLL[id]) pal = ROLL[id](b, r * 1.25, v, c);
  else { b.cyl(r * 1.28, r * 1.36, 0.06, CLASS[c], 0, 0, 0, { glow: 1.05, n: 24 }); pal = kind === 'blast' && BLAST[id] ? BLAST[id](b, h, r) : M[id][Math.min(3, c)](b, h, r, v); }
  m = { geo: b.done(), pal }; cache.set(key, m); return m;
}
