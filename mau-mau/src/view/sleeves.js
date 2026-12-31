// The arm of a person across the table, from the shoulder to the cuff (the looks round, 22 Dec). The same skin as youarm.js ArmSkin (its rings, its elbow, its
// wrist: the hand joins it where it always did), dressed better: the sleeve is as round as the shoulder it comes out of, bunches in the crook of the elbow and
// not all the way round, bags above the cuff, hangs a little under the arm; and its light follows those folds.

import * as THREE from 'three';
import { ArmSkin } from './youarm.js';

const PI = Math.PI, G = (x, w) => Math.exp(-((x / w) ** 2));
const _b = new THREE.Vector3(), _u = new THREE.Vector3(), _d = new THREE.Vector3();
export class Sleeve extends ArmSkin {
  // o: ArmSkin's, and top (the shoulder's radius), loose (how much cloth there is, 0..1), dome (its radius as a share of the upper arm: the sleeve starts as a
  // round end behind the joint, so wherever the arm goes what shows beside the shoulder is a shoulder; it was a cut pipe), crush (how crumpled the light is)
  constructor(o) {
    super({ ...o, from: o.dome ? -0.97 * o.dome : 0 }); { const f = this.geo.attributes.aFab.array, n = this.sides; for (let i = 0; i < this.R; i++) for (let j = 0; j < n; j++) f[(i * n + j) * 3] = Math.min(j, n - j) / n * 0.24; }   // (the cloth's own measure round the arm goes out and back: no seam where it jumped)
    { const n = this.sides, cr = o.crush || 0; this.wr = new Float32Array(this.R * n); for (let i = 0; i < this.R; i++) for (let j = 0; j < n; j++) { const q = this.rings[i].s, a = j / n * PI * 2; this.wr[i * n + j] = cr * (Math.sin(q * 27 + a * 2 + 0.7) * 0.6 + Math.sin(q * 15 - a * 3) * 0.4); } }   // (the creases, worked out once)
    this.bd = new THREE.Vector3(0, 1, 0); this.phi = 0; this.slope = new Float32Array(this.R);
    for (let i = 0; i <= this.RW; i++) { const s = this.rings[i].s, a = this.rings[Math.max(0, i - 1)], b = this.rings[Math.min(this.RW, i + 1)]; this.slope[i] = Math.abs(a.s - b.s) < 0.012 || a.kind !== b.kind ? 0 : Math.max(-0.9, Math.min(0.9, (this.radiusAt(b) - this.radiusAt(a)) / ((b.s - a.s) * 0.3))); }
  }
  radiusAt(g) {
    const o = this.o, s = Math.max(0, g.s), r = this.bare(s), top = o.top || o.rSh, k = Math.max(0, 1 - s / 0.62), t = k * k * (3 - 2 * k), L = o.loose ?? 0.5;
    if (g.s < 0) return top * Math.sqrt(1 - (g.s / o.dome) ** 2);
    if (g.kind === 2 && o.muscle) return (r + (top * 0.94 - o.rSh) * t) * (1 + o.muscle * (0.3 * G(s - 0.52, 0.2) + 0.26 * G(s - 1.24, 0.17) - 0.05 * G(s - 0.98, 0.07)));
    if (g.kind === 2) return (r + (top * 0.9 - o.rSh) * t) * (g.edge === 3 ? 1.01 : 1);
    if (g.kind === 1) return r * (1 + o.cloth * 0.75) + 0.0022;
    const se = this.se - (o.cuffW || 0.075), long = this.se > 1.5;
    const body = r * (1 + o.cloth), hem = long ? 0 : 0.16 * Math.max(0, (s - 0.35) / Math.max(0.2, this.se - 0.35)) ** 1.5;   // (a short sleeve opens toward its hem)
    const bag = long ? L * (0.16 * G(se - 0.085 - s, 0.085) - 0.1 * G(se - s, 0.028)) : 0, folds = long ? L * (0.05 * Math.sin((s - se) * 2 * PI / 0.085) * G(s - se + 0.09, 0.1) + 0.022 * Math.sin(s * 2 * PI / 0.19 + 1)) : 0.02 * Math.sin(s * 20);
    const quilt = o.quilt ? o.quilt * (Math.abs(Math.sin(Math.PI * (s * 0.3 + 0.02) / 0.062)) ** 0.55 - 0.6) * (1 - G(s, 0.12)) : 0;
    return (body + (top - body) * t) * (1 + hem + bag + folds + quilt) * (g.edge === 0 ? 0.985 : 1);
  }
  set(S, E, W, X, Y) {
    _u.subVectors(E, S).normalize(); this.bd.subVectors(W, E).normalize(); const c = this.bd.dot(_u); this.phi = Math.acos(Math.min(1, Math.max(-1, c))); this.bd.addScaledVector(_u, -c); if (this.bd.lengthSq() > 1e-8) this.bd.normalize(); else this.bd.set(0, 1, 0);
    super.set(S, E, W, X, Y);
  }
  ring(i, P0, n, bb, rx, ry, _k, fwd, t, fast) {
    const g = this.rings[i]; if (g.s < 0) fwd = g.s / this.o.dome;
    const cs = g.kind === 0 && g.s > 0.05 ? this.o.crush || 0 : 0, sides = this.sides, pos = this.pos, nor = this.geo.attributes.normal.array, sleeve = g.kind === 0, s = g.s, ds = s - 1, near = sleeve && Math.abs(ds) < 0.42, pk = Math.min(1, this.phi / 1.4), L = this.o.loose ?? 0.5;
    const cw = Math.sqrt(1 - fwd * fwd), sl = fwd || s < 0 ? 0 : this.slope[i] || 0, bx = n.dot(this.bd), by = bb.dot(this.bd), dn = n.y, dm = bb.y;
    const wv = near ? Math.sin(ds * 2 * PI / 0.115) * G(ds, 0.17) : 0, wd = near ? Math.cos(ds * 2 * PI / 0.115) * G(ds, 0.17) * (2 * PI / 0.115) / 0.3 : 0;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = (i * sides + j) * 3; let k = 1, q = sl + (cs ? this.wr[i * sides + j] : 0);
      if (sleeve) {
        const inn = ca * bx + sa * by, down = -(ca * dn + sa * dm);
        if (near) { const w = Math.max(0, 0.25 + 0.75 * inn) * pk; k += 0.12 * w * wv - 0.09 * w * G(ds, 0.07) + 0.07 * Math.max(0, -inn) * pk * G(ds, 0.1); q += 0.12 * w * wd * rx; }
        if (down > 0 && s > 0.15) k += 0.075 * L * down * (1 - G(s - 1.95, 0.25));
      }
      const c = ca * rx * k, d = sa * ry * k;
      pos[o] = P0.x + n.x * c + bb.x * d; pos[o + 1] = P0.y + n.y * c + bb.y * d; pos[o + 2] = P0.z + n.z * c + bb.z * d;
      if (fast) { const cu = ca * cw, su = sa * cw, f = fwd - q * 0.8, l = 1 / Math.sqrt(cu * cu + su * su + f * f); nor[o] = (n.x * cu + bb.x * su + t.x * f) * l; nor[o + 1] = (n.y * cu + bb.y * su + t.y * f) * l; nor[o + 2] = (n.z * cu + bb.z * su + t.z * f) * l; }
    }
  }
}
