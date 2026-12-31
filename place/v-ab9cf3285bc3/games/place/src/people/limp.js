// A LIMP BODY: twenty-one weights held together at the lengths of his own bones, thrown over once and left to the floor, the walls and the machines. It is stepped in fixed steps from the
// blow on, out of nothing but the record of the fall (fall.js) and the house's numbers, so every page gets the same fall without a word more between them. No physics library:
// Rapier would be a megabyte and a world built of every room; this is some 3 ms for a whole fall. `Limp` is the sum, `wear` puts it on a body of gait.js.
import * as THREE from 'three';
import { push, floorAt } from '../plan.js';
import { FALL, standAt } from './fall.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const LIMP = { DT: 1 / 120, IT: 9, G: 10.5, DRAG: 0.996, STILL: 1.35, FLOOR: 0.62, WALL: 0.3 };   // steps a second, rounds a step, how much speed a step keeps, s till he comes to rest, how much of a slide the floor, a wall takes away a step
const [HL, HR, J, PF, SL, SR, N, CF, H0, EL, ER, WL, WR, GL, GR, KL, KR, AL, AR, TL, TR] = Array(21).keys(), n = 21;
export const IS = { HL, HR, J, PF, SL, SR, N, CF, H: H0, EL, ER, WL, WR, GL, GR, KL, KR, AL, AR, TL, TR };
// how heavy a body is beside an ordinary one: 0.75 a thin one, 1 the middle, 2.4 Tiny
export const heft = (B) => clamp((B.shW / 0.2) * ((0.1 + B.belly) / 0.23) * ((B.l1 + B.l2) / 0.425), 0.6, 3);
const STAND = new Map(), _p = { x: 0, z: 0 };
// his joints as he stands, feet on 0, facing +z (make: a fresh gait.js Body of his)
function standing(make, id) { let R = STAND.get(id); if (R) return R; const b = make(); b.step(1 / 60, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => 0); const { B, L, k } = b, at = (m, x, y, z) => new V(x, y, z).applyMatrix4(m), P = [], q = (v) => P.push([v.x, v.y, v.z].map((c) => Math.round(c * 1e5) / 1e5)), hs = B.handScale || 1;
  for (const s of [1, -1]) q(at(k.pelvis, s * L.lx, -L.drop, 0)); q(at(k.pelvis, 0, B.l1, 0)); q(at(k.pelvis, 0, B.bellyC.y, B.belly - 0.1)); q(at(k.chest, B.shW, B.shY, B.shZ)); q(at(k.chest, -B.shW, B.shY, B.shZ)); q(at(k.chest, 0, B.neckBase.y, B.neckBase.z)); q(at(k.chest, 0, B.chestC.y, B.chestD * 0.45)); q(k.hc);
  for (const a of b.arms) q(a.out.E); for (const a of b.arms) q(a.out.W); for (const a of b.arms) q(a.out.W.clone().addScaledVector(a.out.Z, 0.12 * hs)); for (const l of b.legs) q(l.knee); for (const l of b.legs) q(l.ank); for (const l of b.legs) q(new V(l.ank.x + Math.sin(l.yaw) * 0.14, L.ankle - 0.05, l.ank.z + Math.cos(l.yaw) * 0.14));
  if (STAND.size > 40) STAND.clear(); R = { P, B, L }; STAND.set(id, R); return R; }

export class Limp {
  // f: the record of the fall
  constructor(H, make, id, f) {
    const { P, B, L } = standing(make, id), x = this.x = new Float64Array(n * 3), o = this.o = new Float64Array(n * 3), c = Math.cos(f.yaw), s = Math.sin(f.yaw); this.H = H; this.f = f; this.B = B; this.L = L; this.n = 0; let sd = (f.s * 7919 + 13) % 2147483647; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { x[i * 3] = f.x + P[i][0] * c + P[i][2] * s; x[i * 3 + 1] = f.y + P[i][1]; x[i * 3 + 2] = f.z - P[i][0] * s + P[i][2] * c; }
    const hip = Math.max(0.105, B.bellyR.x * 0.55), sh = Math.max(B.armR * 1.35, B.chestD * 0.82), head = Math.max(B.headR3.x, B.headR3.y, B.headR3.z) * 1.05, el = B.armR * 0.85, w = 0.036, g = 0.036, kn = L.tr * 0.95;
    this.r = [hip, hip, 0.12, 0.1, sh, sh, 0.05, B.chestD * 0.55 + 0.01, head, el, el, w, w, g, g, kn, kn, 0.058, 0.058, 0.036, 0.036]; const h = this.heft = heft(B), m = [7 * h, 7 * h, 7 * h, 5 * h, 4.5 * h, 4.5 * h, 4, 6 * h, 4.5, 1.6, 1.6, 0.9, 0.9, 0.4, 0.4, 3.5, 3.5, 1.6, 1.6, 0.6, 0.6]; this.w = m.map((v) => 1 / v);
    // what holds him together: [a, b, least, most]
    const D = (a, b) => { const p = P[a], q = P[b]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, C = this.C = [], bone = (a, b, d = D(a, b)) => C.push([a, b, d, d]), lim = (a, b, lo, hi) => C.push([a, b, D(a, b) * lo, D(a, b) * hi]);
    for (const T of [[HL, HR, J, PF], [J, SL, SR, N, CF]]) for (let i = 0; i < T.length; i++) for (let k = i + 1; k < T.length; k++) bone(T[i], T[k]); bone(N, H0);
    lim(H0, SL, 0.66, 1.3); lim(H0, SR, 0.66, 1.3); lim(H0, CF, 0.68, 1.3); lim(H0, J, 0.8, 1.02);                     // the neck gives, but not off
    lim(N, PF, 0.66, 1.1); lim(CF, PF, 0.5, 1.22); for (const [a, b] of [[SL, HL], [SR, HR], [SL, HR], [SR, HL]]) lim(a, b, 0.76, 1.1);      // and the back: a bend, some turning
    for (const k of [0, 1]) { const S = SL + k, E = EL + k, W = WL + k, G = GL + k, U = HL + k, K = KL + k, A = AL + k, T = TL + k, hs = B.handScale || 1; bone(S, E, B.upper); bone(E, W, B.fore); bone(W, G); C.push([S, W, (B.upper + B.fore) * 0.42, (B.upper + B.fore) * 0.985]); C.push([E, G, (B.fore + 0.12 * hs) * 0.9, (B.fore + 0.12 * hs)]); bone(U, K, L.thigh); bone(K, A, L.shin); C.push([U, A, (L.thigh + L.shin) * 0.45, (L.thigh + L.shin) * 0.985]); bone(A, T); lim(K, T, 0.86, 1.08); C.push([K, N, 0.24 + B.belly * 0.3, 9]); C.push([K, PF, kn + 0.09, 9]); C.push([K, HL + 1 - k, 0.2, 9]); }
    C.push([KL, KR, kn * 2 + 0.005, 0.62], [AL, AR, 0.13, 0.95], [TL, TR, 0.09, 9], [AL, TR, 0.1, 9], [AR, TL, 0.1, 9], [WL, WR, 0.09, 9], [GL, GR, 0.08, 9]); for (const a of [WL, WR, GL, GR]) C.push([a, H0, head + 0.045, 9]); for (const a of [KL, KR, AL, AR]) C.push([a, H0, head + 0.06, 9]);
    // the blow: the chest and the head go, the hips after them, the feet stay; a little chance in every limb
    const v = FALL.PUSH[f.k] / h ** 0.45, tall = P[H0][1]; for (let i = 0; i < n; i++) { const u = clamp((P[i][1] - 0.15) / (tall - 0.15), 0, 1), a = v * u ** 1.3, j = 0.45 * (1 - 0.6 * (i <= H0)) * u, q = [f.dx * a + (rnd() - 0.5) * j, 0.1 * u, f.dz * a + (rnd() - 0.5) * j]; for (let k = 0; k < 3; k++) o[i * 3 + k] = x[i * 3 + k] - q[k] * LIMP.DT; }
    // a turn about himself, one way or the other; the knees give at once
    { const tw = (rnd() < 0.5 ? -1 : 1) * (0.5 + 0.7 * rnd()) / h ** 0.4; for (const [i, q] of [[SL, 1], [SR, -1], [EL, 1.4], [ER, -1.4]]) { o[i * 3] -= tw * q * B.shW * s * LIMP.DT; o[i * 3 + 2] -= tw * q * B.shW * c * LIMP.DT; } const b = 0.7 + 0.5 * rnd(); for (const i of [KL, KR]) { o[i * 3] -= s * b * LIMP.DT; o[i * 3 + 2] -= c * b * LIMP.DT; } }
    // whoever stands at a wall has no hand in it to begin with
    for (let i = 0; i < n; i++) { const X = x[i * 3], Z = x[i * 3 + 2]; _p.x = f.x; _p.z = f.z; for (let k = 1; k <= 14; k++) { _p.x += (X - f.x) / 14; _p.z += (Z - f.z) / 14; push(H, _p, this.r[i], null, x[i * 3 + 1]); } o[i * 3] += _p.x - X; o[i * 3 + 2] += _p.z - Z; x[i * 3] = _p.x; x[i * 3 + 2] = _p.z; }
    // (and is whole before he goes: pulled together where he stands, without being thrown by it)
    for (let i = 0; i < n * 3; i++) o[i] = x[i] - o[i]; { const v = Float64Array.from(o); for (let k = 0; k < 14; k++) { this.hold(); this.house(false); } for (let i = 0; i < n * 3; i++) o[i] = x[i] - v[i]; }
    this.a = Float64Array.from(x); this.F = [new M4(), new M4(), new M4()]; this.eye = [x[H0 * 3], x[H0 * 3 + 1], x[H0 * 3 + 2]]; this.hitAt = -1; this.end = null;
  }
  get at() { return this.n * LIMP.DT; }
  // on to s seconds after the blow; from LIE on he lies as he lies
  to(s) { const m = Math.min(Math.ceil(Math.max(0, Math.min(s, this.f.l)) / LIMP.DT), Math.ceil(2.4 / LIMP.DT)); while (this.n < m) this.step(); this.u = this.n * LIMP.DT > s ? 1 - (this.n * LIMP.DT - s) / LIMP.DT : 1; return this; }
  get(i, v) { const a = this.a, x = this.x, u = this.u ?? 1; i *= 3; return v.set(a[i] + (x[i] - a[i]) * u, a[i + 1] + (x[i + 1] - a[i + 1]) * u, a[i + 2] + (x[i + 2] - a[i + 2]) * u); }
  step() {
    const { x, o, H } = this, t = this.n * LIMP.DT, dt2 = LIMP.DT * LIMP.DT; this.a.set(x); const still = t < LIMP.STILL ? 0 : Math.min(1, (t - LIMP.STILL) / 0.5), keep = LIMP.DRAG * (1 - 0.14 * still); if (t > LIMP.STILL + 0.75) { this.n++; return; }
    for (let i = 0; i < n * 3; i++) { const v = (x[i] - o[i]) * keep; o[i] = x[i]; x[i] += v; if (i % 3 === 1) x[i] -= LIMP.G * dt2; }
    if (t > 0.45 && t < 1.3 && x[H0 * 3 + 1] - (floorAt(H, x[H0 * 3], x[H0 * 3 + 2]) ?? this.f.y) > 0.4) for (const i of [H0, N, SL, SR, CF]) { x[i * 3] += this.f.dx * 7 * dt2; x[i * 3 + 2] += this.f.dz * 7 * dt2; }   // (sitting on his heels he goes on over)
    this.shape(); for (let it = 0; it < LIMP.IT; it++) {
      this.hold();
      if (it === 4 || it === LIMP.IT - 1) { this.knees(); this.apart(); this.house(it === LIMP.IT - 1); } }
    if (still) { const a = this.a, q = 1 - 0.9 * still; for (let i = 0; i < n * 3; i++) x[i] = a[i] + (x[i] - a[i]) * q; }   // (he comes to rest: no trembling)
    this.n++; const e = this.eye, k = 0.055; for (let q = 0; q < 3; q++) e[q] += (x[H0 * 3 + q] - e[q]) * k; if (this.hitAt < 0 && (x[J * 3 + 1] - (floorAt(H, x[J * 3], x[J * 3 + 2], true) ?? this.f.y)) < 0.32) this.hitAt = this.n * LIMP.DT;
  }
  // his bones, and how far he bends
  hold() { const { x, w, C } = this;
      for (let c = 0; c < C.length; c++) { const q = C[c], a = q[0] * 3, b = q[1] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, want = d < q[2] ? q[2] : d > q[3] ? q[3] : d; if (want === d) continue; const wa = w[q[0]], wb = w[q[1]], k = (d - want) / d / (wa + wb); x[a] += dx * k * wa; x[a + 1] += dy * k * wa; x[a + 2] += dz * k * wa; x[b] -= dx * k * wb; x[b + 1] -= dy * k * wb; x[b + 2] -= dz * k * wb; }
  }
  // the frames of his hips and his chest, out of the weights
  shape() { const x = this.x, F = this.F, g = (i, v) => v.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]); frames(g, this.B, this.L, F, null); this.I0 = (this.I0 || new M4()).copy(F[0]).invert(); this.I1 = (this.I1 || new M4()).copy(F[1]).invert(); }
  // moved out of something without being thrown out of it
  shift(p, dx, dy, dz) { const { x, o } = this; x[p] += dx; x[p + 1] += dy; x[p + 2] += dz; o[p] += dx; o[p + 1] += dy; o[p + 2] += dz; }
  // a knee bends one way only: before the line from the hip to the ankle, as his hips are turned
  knees() { const x = this.x, e = this.F[0].elements; for (const k of [0, 1]) { const U = (HL + k) * 3, K = (KL + k) * 3, A = (AL + k) * 3, lx = x[A] - x[U], ly = x[A + 1] - x[U + 1], lz = x[A + 2] - x[U + 2], L = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1; let fx = (ly * e[2] - lz * e[1]) / L, fy = (lz * e[0] - lx * e[2]) / L, fz = (lx * e[1] - ly * e[0]) / L; const m = Math.sqrt(fx * fx + fy * fy + fz * fz); if (m < 0.2) continue; fx /= m; fy /= m; fz /= m;
    const kx = x[K] - (x[U] + x[A]) / 2, ky = x[K + 1] - (x[U + 1] + x[A + 1]) / 2, kz = x[K + 2] - (x[U + 2] + x[A + 2]) / 2, d = kx * fx + ky * fy + kz * fz, B = Math.sqrt(kx * kx + ky * ky + kz * kz), need = Math.max(0.015, B * 0.72) - d; if (need <= 0) continue; const q = Math.min(need, 0.03) * 0.5; this.shift(K, fx * q, fy * q, fz * q); this.shift(A, -fx * q * 0.5, -fy * q * 0.5, -fz * q * 0.5); } }
  // arms and feet stay out of his trunk, hands and elbows out of his legs
  apart() {
    const { x, B, L, F } = this; for (const [f, I, c, R] of [[F[0], this.I0, B.bellyC, B.bellyR], [F[1], this.I1, B.chestC, B.chestR]]) { const m = f.elements, i = I.elements; for (let k = EL; k <= AR; k++) { const p = k * 3, pad = this.r[k] + (k >= KL ? 0.02 : 0.012), X = x[p], Y = x[p + 1], Z = x[p + 2], a = R.x + pad, b = R.y + pad, d = R.z + pad, u = (i[0] * X + i[4] * Y + i[8] * Z + i[12] - c.x) / a, v = (i[1] * X + i[5] * Y + i[9] * Z + i[13] - c.y) / b, w = (i[2] * X + i[6] * Y + i[10] * Z + i[14] - c.z) / d, q = Math.sqrt(u * u + v * v + w * w); if (q >= 1 || q < 1e-4) continue; const g = Math.min(0.02, (1 - q) * Math.min(a, b, d)); let gx = u / a, gy = v / b, gz = w / d; const l = g / Math.sqrt(gx * gx + gy * gy + gz * gz); gx *= l; gy *= l; gz *= l; this.shift(p, m[0] * gx + m[4] * gy + m[8] * gz, m[1] * gx + m[5] * gy + m[9] * gz, m[2] * gx + m[6] * gy + m[10] * gz); } }
    for (let k = EL; k <= GR; k++) for (const s of [0, 1]) for (const [a, b, R] of [[HL + s, KL + s, L.tr * 1.05], [KL + s, AL + s, L.tr * 0.85]]) { const p = k * 3, q = a * 3, e = b * 3, ux = x[e] - x[q], uy = x[e + 1] - x[q + 1], uz = x[e + 2] - x[q + 2], t = clamp(((x[p] - x[q]) * ux + (x[p + 1] - x[q + 1]) * uy + (x[p + 2] - x[q + 2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), dx = x[p] - x[q] - ux * t, dy = x[p + 1] - x[q + 1] - uy * t, dz = x[p + 2] - x[q + 2] - uz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, g = R + this.r[k] + 0.012 - d; if (g <= 0) continue; const h = Math.min(g, 0.02) / d; this.shift(p, dx * h, dy * h, dz * h); }
  }
  // the floor (its real steps), and whatever stands at that height: he comes to rest against it, he never goes through
  house(last) {
    const { x, o, r, H } = this; for (let i = 0; i < n; i++) { const p = i * 3, R = r[i]; _p.x = x[p]; _p.z = x[p + 2]; push(H, _p, R, null, x[p + 1]); const dx = _p.x - x[p], dz = _p.z - x[p + 2]; if (dx || dz) { x[p] = _p.x; x[p + 2] = _p.z; if (last) { const d = Math.sqrt(dx * dx + dz * dz), nx = dx / d, nz = dz / d, vx = x[p] - o[p], vz = x[p + 2] - o[p + 2], v = vx * nx + vz * nz, k = LIMP.WALL; o[p] = x[p] - (vx - v * nx) * (1 - k); o[p + 2] = x[p + 2] - (vz - v * nz) * (1 - k); o[p + 1] += (x[p + 1] - o[p + 1]) * 0.1; } }
      const f = floorAt(H, x[p], x[p + 2], true) ?? this.f.y, up = f + R - x[p + 1]; if (up <= 0) continue; if (up > 0.24 && f > this.f.y) { /* the riser of a step he hasn't got over: before it, not on it */ x[p] = o[p]; x[p + 2] = o[p + 2]; continue; } x[p + 1] += up; o[p + 1] = x[p + 1]; if (!last) continue; const k = LIMP.FLOOR; o[p] += (x[p] - o[p]) * k; o[p + 2] += (x[p + 2] - o[p + 2]) * k; }
  }
  // where he gets up again (only asked once he lies)
  stand() { if (!this.end) { this.to(this.f.l); const x = this.x, p = standAt(this.H, (x[HL * 3] + x[HR * 3]) / 2, (x[HL * 3 + 2] + x[HR * 3 + 2]) / 2, this.f); this.end = p; } return this.end; }
}
// hips, chest and head as three frames (metres and turns of the house) out of the weights
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _g = new V(), _h = new V(), _m = new M4(), _m2 = new M4();
function frames(get, B, L, F, turn) {
  get(HL, _a); get(HR, _b); get(J, _c); _d.addVectors(_a, _b).multiplyScalar(0.5); _e.subVectors(_c, _d).normalize(); _g.subVectors(_a, _b); _g.addScaledVector(_e, -_g.dot(_e)).normalize(); _h.crossVectors(_g, _e); F[0].makeBasis(_g, _e, _h).setPosition(_d.addScaledVector(_e, L.drop));
  get(SL, _a); get(SR, _b); get(N, _d); _g.subVectors(_a, _b).normalize(); _e.subVectors(_d, _c); _h.crossVectors(_g, _e).normalize(); _e.crossVectors(_h, _g); F[1].makeBasis(_g, _e, _h).setPosition(_c);
  if (turn == null) return; get(H0, _a); _e.subVectors(_a, _d).normalize(); _g.addScaledVector(_e, -_g.dot(_e)).normalize(); _h.crossVectors(_g, _e); F[2].makeBasis(_g, _e, _h).multiply(_m.makeRotationY(turn)).setPosition(_d);
}

// ---- on a body (gait.js Body b, already standing or crouching where he will get up). w: 1 limp .. 0 himself again
const F3 = [new M4(), new M4(), new M4()], q1 = new Q(), q2 = new Q(), p1 = new V(), p2 = new V(), one = new V(1, 1, 1), qm = (m, q) => q.setFromRotationMatrix(m);
const slerp = (m, to, w, at) => { qm(m, q1); qm(to, q2); m.compose(at, q1.slerp(q2, w), one); };
// (getting up: the feet come under him first, his seat stays low till they are there, the hands push off the floor)
export function wearTrunk(b, S, w, feet = w) {
  const k = b.k, B = b.B; frames((i, v) => S.get(i, v), B, b.L, F3, 0); const face = F3[1].elements[9], side = S.f.s % 2 ? 1 : -1; if (face < 0) F3[2].multiply(_m2.makeRotationY(side * 1.25 * Math.min(1, -face * 1.6)));   // (on his face he turns the head to a side)
  p1.setFromMatrixPosition(k.pelvis); p2.setFromMatrixPosition(F3[0]); { const y = p1.y + (p2.y - p1.y) * (feet < w ? w ** 0.62 : w); p1.lerp(p2, (w + feet) / 2); p1.y = y + (feet < w ? 0.04 * Math.sin(Math.PI * w) : 0); } slerp(k.pelvis, F3[0], w, p1); p1.set(0, B.l1, 0).applyMatrix4(k.pelvis); slerp(k.chest, F3[1], w, p1); p1.copy(B.neckBase).applyMatrix4(k.chest); _m.copy(k.neck); slerp(k.neck, F3[2], w * 0.6 + 0.4 * w * w, p1); p1.set(0, B.neck, 0).applyMatrix4(k.neck); slerp(k.head, F3[2], w, p1);
  k.sh[0].set(B.shW, B.shY, B.shZ).applyMatrix4(k.chest); k.sh[1].set(-B.shW, B.shY, B.shZ).applyMatrix4(k.chest); k.hc.copy(B.headC).applyMatrix4(k.head); k.body.copy(k.pelvis).multiply(_m.makeTranslation(0, -B.hipY, 0)); k.root.copy(k.body); k.seat.copy(k.body); k.chair.copy(k.body);
}
// a point as far from another as the walls and the things between them let it (r: how thick it is). -> true if something was in the way
function clear(H, from, to, r) { _p.x = from.x; _p.z = from.z; for (let k = 1; k <= 8; k++) { _p.x += (to.x - from.x) / 8; _p.z += (to.z - from.z) / 8; push(H, _p, r, null, from.y + (to.y - from.y) * k / 8); } if (Math.hypot(_p.x - to.x, _p.z - to.z) < 0.004) return false; to.x = _p.x; to.z = _p.z; return true; }
// a joint in the middle of a limb: from A as far as l1, from the end as far as l2, toward `pole`
function bend(A, W, pole, l1, l2, out) { _a.subVectors(W, A); let d = _a.length() || 1e-6; _a.divideScalar(d); const m = clamp(d, Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.998); if (m !== d) { W.copy(A).addScaledVector(_a, m); d = m; } pole.addScaledVector(_a, -pole.dot(_a)); if (pole.lengthSq() < 1e-8) pole.set(0, 1, 0.01).addScaledVector(_a, -_a.y); pole.normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); return out.copy(A).addScaledVector(_a, l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c)); }
const dirOf = (A, K, W, o) => { _a.subVectors(W, A).normalize(); o.subVectors(K, A); return o.addScaledVector(_a, -o.dot(_a)).normalize(); }, pa = new V(), pb = new V(), K = new V(), E1 = new V();
export function wearLeg(b, l, S, w, lift = 0, floor = null) {
  const L = b.L, i = l.side > 0 ? 0 : 1, HP = l.hipP; dirOf(HP, l.knee, l.ank, pa); S.get(HL + i, p1); S.get(KL + i, p2); S.get(AL + i, E1); dirOf(p1, p2, E1, pb); pa.lerp(pb, w); l.ank.lerp(E1, w); l.ank.y += lift; bend(HP, l.ank, pa, L.thigh, L.shin, l.knee); if (floor != null) for (let i = 0; i < 16 && l.knee.y < floor + L.tr * 0.85; i++) { pa.y += 0.7; if (i > 2) l.ank.y += 0.03; bend(HP, l.ank, pa, L.thigh, L.shin, l.knee); }   // (a knee that would go through the floor goes up instead)
  const bone = (m, a, q) => { _a.subVectors(a, q).normalize(); _b.copy(pa).addScaledVector(_a, -pa.dot(_a)).normalize(); _c.crossVectors(_a, _b); m.makeBasis(_c, _a, _b).setPosition(a); }; bone(l.th, HP, l.knee); bone(l.sh, l.knee, l.ank);
  S.get(TL + i, p2); _b.subVectors(p2, E1).normalize(); S.get(KL + i, p1); _a.subVectors(p1, E1); _a.addScaledVector(_b, -_a.dot(_b)).normalize(); _b.applyAxisAngle(_c.crossVectors(_a, _b).normalize(), -0.34); _a.crossVectors(_b, _c).normalize(); _m.makeBasis(_c.crossVectors(_a, _b), _a, _b); slerp(l.ft, _m, w, l.ank);
}
export function wearArm(b, a, S, w, floor = null) {
  const o = a.out, B = b.B, i = a.side > 0 ? 0 : 1; o.S.copy(b.k.sh[i]); dirOf(o.S, o.E, o.W, pa); S.get(SL + i, p1); S.get(EL + i, p2); S.get(WL + i, E1); dirOf(p1, p2, E1, pb); pa.lerp(pb, w); o.W.lerp(E1, w); if (floor != null) { const q = Math.sin(Math.PI * clamp(w * 1.15 - 0.08, 0, 1)) ** 0.7; if (q > 0) { const e = b.k.chest.elements, sd = a.side; p1.set(o.S.x + (e[0] * sd * 0.08), floor + 0.055, o.S.z + (e[2] * sd * 0.08)); o.W.lerp(p1, q * 0.85); pa.lerp(p2.set(e[0] * sd, 0.6, e[2] * sd), q * 0.35); } if (w < 0.98) clear(S.H, o.S, o.W, 0.05); } bend(o.S, o.W, pa, B.upper, B.fore, o.E); if (floor != null && w < 0.98) for (let i = 0; i < 4; i++) { p2.copy(o.E); const low = o.E.y < floor + B.armR; if (!clear(S.H, o.S, p2, B.armR + 0.01) && !low) break; pa.add(p2.sub(o.E).multiplyScalar(6)); if (low) pa.y += 0.5; bend(o.S, o.W, pa, B.upper, B.fore, o.E); }   // (his elbow goes round what is beside him)
  S.get(WL + i, E1); S.get(GL + i, p2); p2.sub(E1).normalize(); o.Z.lerp(p2, w).normalize(); _b.subVectors(o.W, o.E).normalize(); if (_b.dot(o.Z) < 0.65) o.Z.lerp(_b, 0.5).normalize(); p1.set(0, 1, 0); if (Math.abs(o.Z.y) > 0.9) p1.set(b.k.chest.elements[8], b.k.chest.elements[9], b.k.chest.elements[10]); o.Y.lerp(p1, w); o.Y.addScaledVector(o.Z, -o.Y.dot(o.Z)).normalize(); o.X.crossVectors(o.Y, o.Z).normalize(); o.Y.crossVectors(o.Z, o.X); o.hand.makeBasis(o.X, o.Y, o.Z).setPosition(o.W); if (w > 0.4) a.shape = 'rest';
}
// how much of him is limp s seconds after the blow, and how deep he still crouches as he comes up
export const feetAt = (f, s) => (s < f.l ? limpAt(f, s) : 1 - ease((s - f.l) / (FALL.UP * 0.4))), limpAt = (f, s) => (s < FALL.IN ? ease(s / FALL.IN) : s < f.l ? 1 : 1 - ease((s - f.l) / (FALL.UP * 0.68))), kneesAt = (f, s) => (s < 0.3 ? 0 : 1 - ease((s - f.l - FALL.UP * 0.55) / (FALL.UP * 0.45)));
