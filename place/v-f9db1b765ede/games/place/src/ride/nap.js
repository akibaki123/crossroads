// WHERE HE WAKES. The ride ends in the black in the middle of a moment; then he opens his eyes somewhere else in the house, under a blanket, and it was a dream.
// WAKE is the only thing to change when he is to wake in another room. The blanket always lies there; while somebody is out on the ride it slowly fills, so nobody ever sees
// him come out of nothing: he was under it.
import * as THREE from 'three';
import { out } from '../plan.js';
import { ease } from './way.js';
import { who, spotFor } from './clock.js';
import { WAKE as SPOTS } from '../rooms/igre/index.js';
export const WAKE = {
  ...SPOTS, y: SPOTS.y + SPOTS.h, h: 0.03,                    // the cosy room's deep sofa (its own numbers, rooms/igre/index.js): so deep that he sits up on it with his knees drawn up, the seat is his floor
  black: 2.0, open: 2.1,                                       // s of black, then his eyes open, this long
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// how a blanket lies over somebody who sits with his knees up: u from the wall out, d: how far it has slid off his shoulders
const over = (u, d) => { const top = 1.02 - 0.66 * d, knee = 0.56 - 0.04 * d, k = ease((u - 0.3) / 0.3), a = top + (knee - top) * k; return u < 0.62 ? a : a * (1 - ease((u - 0.62) / 0.34)); };
const NX = 46, NU = 22, X0 = -0.42, X1 = 0.42, DEEP = 1.24;
export class Nap {
  constructor({ H, house, door }) { this.H = H; this.house = house; this.door = door; this.r = H.rooms.get(WAKE.room) || null; this.k = [0, 0, 0]; this.d = [0, 0, 0]; this.mesh = null; this.lid = 1; this.S = null; }
  spot(i) { const [x, z] = WAKE.spots[i] || WAKE.spots[0], p = out(this.r, x, z); return { x: p[0], z: p[1], y: this.r.y + WAKE.y, yaw: WAKE.yaw + this.r.yaw }; }
  of(id) { const N = this.S && this.S.nap; if (!N || !this.r) return null; for (const i in N) if (N[i].id === id) return { i: +i, at: N[i].at }; return null; }
  slid(at, now) { return ease((now - at - WAKE.black - 0.5) / 1.6); }
  // how somebody sits under it, for gait.js
  does(id) { const n = this.of(id); if (!n) return null; const s = this.spot(n.i); return { kind: 'seat', x: s.x, y: s.y, z: s.z, yaw: s.yaw, h: WAKE.h, table: 0.44, nap: n }; }
  // seen by the others: only from when the blanket slides off him (till then it is him)
  shown(n, now) { return this.slid(n.at, now) > 0.03; }
  build(live) {
    const S0 = WAKE.spots, a = Math.min(...S0.map((q) => q[0])) + X0, b = Math.max(...S0.map((q) => q[0])) + X1, nx = NX, nu = NU, n = (nx + 1) * (nu + 1), g = new THREE.BufferGeometry(), c = Math.cos(WAKE.yaw), base = this.r.y + WAKE.y, L = [0, 0, 0];
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.cloth = new Float32Array(n * 3); const uv = new Float32Array(n * 2), am = new Float32Array(n * 2), ix = []; this.at = [];
    const C = [0x9a2f2a, 0xd8a24a, 0x3a5a78, 0xe6d8b4, 0x5a6a3a].map((q) => new THREE.Color(q)), back = S0[0][1] - c * WAKE.wall;
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = a + (b - a) * i / nx, u = 0.02 + DEEP * j / nu, z = back + c * u, e = (i * 0.9 + 0.5) % 6, f = (j * 0.9 + 0.5) % 6, sq = Math.floor(i * 0.9 / 6) + Math.floor(j * 0.9 / 6) * 3, ring = Math.max(Math.abs(e - 3), Math.abs(f - 3)), q = ring > 2.3 ? C[3] : ring > 1.2 ? C[sq % 3] : C[(sq + 1) % 5]; this.at.push([x, u, z]); this.cloth.set([q.r, q.g, q.b], k * 3); uv[k * 2] = x; uv[k * 2 + 1] = u; am[k * 2] = 8; am[k * 2 + 1] = 0; const p = out(this.r, x, z); live.light(p[0], base + 0.2, p[1], 0, 1, 0, L); for (let w = 0; w < 3; w++) this.cloth[k * 3 + w] *= L[w] * 1.05; }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, e = k + nx + 1; if (c < 0) ix.push(k, k + 1, e, k + 1, e + 1, e); else ix.push(k, e, k + 1, k + 1, e, e + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aM', new THREE.BufferAttribute(am, 2)); g.setIndex(ix);
    const m = live.mat.clone(); for (const q in live.mat.uniforms) m.uniforms[q] = live.mat.uniforms[q]; m.side = THREE.DoubleSide; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; live.group.add(this.mesh); this.shape();
  }
  shape() {
    const { pos, nor, col, cloth, at } = this, nx = NX, nu = NU, base = this.r.y + WAKE.y, H = new Float32Array(at.length), w3 = WAKE.spots.length;
    for (let q = 0; q < at.length; q++) { const [x, u] = at[q]; let h = 0.035 + 0.05 * (0.5 + 0.5 * Math.sin(x * 9 + u * 5)) * (0.6 + 0.4 * Math.sin(u * 11 - x * 4)) + 0.04 * Math.exp(-((u - 0.35) ** 2) * 9); h *= 1 - 0.7 * ease((u - 1.0) / 0.24); for (let i = 0; i < w3; i++) { if (this.k[i] < 0.003) continue; const dx = Math.abs(x - WAKE.spots[i][0]), wide = u < 0.42 ? 0.24 : 0.27, side = 1 - ease((dx - wide) / 0.13), f = over(u, this.d[i]) * side * this.k[i] * (1 + 0.03 * Math.sin(x * 23 + u * 17)); if (f > h) h = f + (h * 0.15) * (1 - side); } H[q] = h; }
    const sx = at[1][0] - at[0][0], su = DEEP / nu, c = Math.cos(WAKE.yaw); for (let j = 0; j <= nu; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, [x, , z] = at[k], p = out(this.r, x, z); pos[k * 3] = p[0]; pos[k * 3 + 1] = base + H[k]; pos[k * 3 + 2] = p[1]; const a = H[k - (i ? 1 : 0)], b = H[k + (i < nx ? 1 : 0)], e = H[k - (j ? nx + 1 : 0)], f = H[k + (j < nu ? nx + 1 : 0)], dx = -(b - a) / (2 * sx), du = -(f - e) / (2 * su), l = Math.hypot(dx, 1, du), sh = clamp(0.42 + 0.5 * (1 + du * 0.55) / l, 0.25, 1.15); nor[k * 3 + 1] = 1 / l; nor[k * 3] = dx / l; nor[k * 3 + 2] = du / l * c; for (let q = 0; q < 3; q++) col[k * 3 + q] = cloth[k * 3 + q] * sh; }
    for (const n of ['position', 'normal', 'color']) this.mesh.geometry.attributes[n].needsUpdate = true;
  }
  // every frame; bench: the bench's state
  tick(dt, bench, now, way) {
    if (!this.r) return; const S = (this.S = who(bench, now)), live = this.house.live.get(WAKE.room); if (!this.mesh && live && live.ready) this.build(live); let ch = false;
    const want = [0, 0, 0], sl = [0, 0, 0]; if (S.go != null && way) for (const k in S.on) { const i = spotFor(S, k, S.on[k].id); want[i] = Math.max(want[i], ease((now - S.go - way.T.drop) / 14)); }   // (while he is out it fills, too slowly to be seen)
    for (const i in S.nap) { want[i] = Math.max(want[i], this.k[i], ease((now - S.nap[i].at) / 1.7)); sl[i] = this.slid(S.nap[i].at, now); }
    for (let i = 0; i < 3; i++) { const k = want[i] >= this.k[i] ? want[i] : Math.max(want[i], this.k[i] - dt / 0.7), d = S.nap[i] ? sl[i] : k <= 0 ? 0 : this.d[i]; if (Math.abs(k - this.k[i]) > 1e-4 || Math.abs(d - this.d[i]) > 1e-4) ch = true; this.k[i] = k; this.d[i] = d; } if (ch) this.stale = true; if (this.stale && this.mesh && live.group.visible) { this.stale = false; this.shape(); }
  }
  // --- himself: his eyes, from the moment it is black
  eyes(n, look, now, T) {
    const s = this.spot(n.i), u = now - n.at, o = clamp((u - WAKE.black) / WAKE.open, 0, 1), sn = Math.sin(s.yaw), c = Math.cos(s.yaw), nod = 1 - ease((u - WAKE.black - 0.3) / 2.2); this.awake = o > 0.35;
    // heavy lids: a slit, shut again, open
    this.lid = u < WAKE.black ? 1 : o >= 1 ? 0 : 1 - clamp(o < 0.3 ? 0.34 * ease(o / 0.22) : o < 0.46 ? 0.34 * (1 - ease((o - 0.3) / 0.14)) : ease((o - 0.46) / 0.54), 0, 1);
    return { x: s.x + sn * 0.14, y: s.y + WAKE.h + 0.76 - 0.05 * nod, z: s.z + c * 0.14, yaw: s.yaw + look.yaw, pitch: look.pitch - 0.3 * nod + 0.01 * Math.sin(T * 1.6), roll: 0.13 * nod, fov: 64 };
  }
}
// the lids themselves: one black cloth over the picture with a slit in it
export function lids(k) { if (k <= 0) return ''; if (k >= 1) return '#000'; const h = (1 - k) * 95; return `radial-gradient(ellipse ${70 + 60 * (1 - k)}vw ${h.toFixed(1)}vh at 50% 52%, transparent 0%, transparent 62%, rgba(0,0,0,.75) 86%, #000 100%)`; }
