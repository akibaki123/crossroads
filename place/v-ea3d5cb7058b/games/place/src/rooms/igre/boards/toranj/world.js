// TORANJ, the wood: the tower as real bodies (Rapier, passed in) and a finger on it. It runs only on the page of whoever is on turn; the others are told what moved. Pure: Node runs it.
// The finger holds a point of a block with a spring that has a limit: what carries weight resists and takes its neighbours along; it never jumps to the mouse, and where nothing pulls nothing moves.
import { N, L, W, H, sizesOf, storeys, topOf } from './blocks.js';
export const PHYS = { DT: 1 / 120, IT: 16, FREQ: 480, MU: 0.36, TABLE: 0.5, RHO: 560, G: 9.81, ANG: 0.6, LIN: 0.05, SET: 10, SETTLE: 120 };
export const FINGER = {
  K: 260, C: 5.5,            // N/m, N s/m: how hard it pulls for how far the mouse is ahead of the block, and how thickly it goes
  F: 3.4,                    // N: more than this a finger doesn't pull
  HOLD: 0.9, LEVEL: 0.045,    // N, N m: what it carries of a block that has come half out, and how level it keeps it
  TAP: [0.0022, 0.05, 0.55],  // a tap: so far in, in so long, so hard at most (m, s, N)
  JERK: [0.3, 0.7, 14, 12],  // m/s: faster than this it is a jerk, and altogether one at that; a jerk pulls so much harder (N), and lifts (N): it takes along what lies on top
};
export const CARRY = { UP: 0.03, SEC: 1.15, DOWN: 0.17, FOLLOW: 16, FAR: 0.034, SNAP: 0.009, LET: 0.004 };   // m over the top while he looks for the place; s to get it there; s to set it down; how quickly it goes after his hand (1/s); how far off the middle it may lie; a place this near draws it in; the last bit it falls
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inv = (q) => [-q[0], -q[1], -q[2], q[3]];

export class Wood {
  // half: half the table's side; turn: how the tower stands on it; down: the floor under the table's top; bodies: who sits round it [[x, z, r, y0, y1]] in the tower's metres
  constructor(R, { half = 0.42, turn = Math.PI / 4, down = -0.38, bodies = [], seed = 1 } = {}) {
    this.R = R; const w = this.w = new R.World({ x: 0, y: -PHYS.G, z: 0 }), p = w.integrationParameters; w.timestep = PHYS.DT; p.lengthUnit = 0.05; p.numSolverIterations = PHYS.IT; p.contact_natural_frequency = PHYS.FREQ;
    this.eq = new R.EventQueue(true); const C = R.ColliderDesc, q = { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) };
    this.table = w.createCollider(C.cuboid(half, 0.02, half).setTranslation(0, -0.02, 0).setRotation(q).setFriction(PHYS.TABLE)).handle; w.createCollider(C.cuboid(3, 0.25, 3).setTranslation(0, down - 0.25, 0).setFriction(0.7));
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) w.createCollider(C.cuboid(x ? 0.2 : 3, 3, z ? 0.2 : 3).setTranslation(x * 1.9, down + 2.8, z * 1.9).setRestitution(0.2));   // (what is flung stays in the room)
    for (const [x, z, r, y0, y1] of bodies) w.createCollider(C.capsule(Math.max(0.01, (y1 - y0) / 2 - r), r).setTranslation(x, (y0 + y1) / 2, z).setFriction(0.5).setRestitution(0.1));
    this.b = []; this.c = []; this.by = new Map(); this.acc = 0; this.T = 0; this.hits = []; this.grip = null; this.fly = null; this.laid = -1; this.out = -1; this.still = 0; this.force = [0, 0, 0]; this.seed(seed);
  }
  // it is falling: nothing has to stand any more, so half the sums will do
  rough(on) { const p = this.w.integrationParameters; p.numSolverIterations = on ? 8 : PHYS.IT; p.contact_natural_frequency = on ? 240 : PHYS.FREQ; }
  free() { try { this.eq.free(); this.w.free(); } catch { /* gone already */ } }
  seed(seed) {
    for (const b of this.b) this.w.removeRigidBody(b); this.b = []; this.c = []; this.by.clear(); this.Z = sizesOf(seed); this.m = [];
    for (let i = 0; i < N; i++) { const [l, h, w] = this.Z[i], b = this.w.createRigidBody(this.R.RigidBodyDesc.dynamic().setAngularDamping(PHYS.ANG).setLinearDamping(PHYS.LIN).setTranslation(0, 5 + i, 0)), c = this.w.createCollider(this.R.ColliderDesc.cuboid(w, h, l).setFriction(PHYS.MU).setRestitution(0.05).setDensity(PHYS.RHO).setActiveEvents(this.R.ActiveEvents.COLLISION_EVENTS), b); this.b.push(b); this.c.push(c); this.by.set(c.handle, i); this.m.push(8 * l * h * w * PHYS.RHO); }
  }
  // the tower as somebody left it. The weight has to find its way down through it first (settle): thickly damped, so nothing is seen of it, a few steps a picture; ready() says when it has
  set(P, now = false) { this.rough(false); this.drop(); this.out = -1; this.fly = null; this.laid = -1; P.forEach((p, i) => { const b = this.b[i]; b.setEnabled(true); b.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); b.setRotation({ x: p[3], y: p[4], z: p[5], w: p[6] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); b.setLinearDamping(PHYS.SET); b.setAngularDamping(PHYS.SET); }); this.still = 0; this.hits.length = 0; this.settling = PHYS.SETTLE; if (now) this.settle(999); }
  settle(n = 10) { while (n-- > 0 && this.settling > 0) { this.w.step(); if (--this.settling === 0) { for (const b of this.b) { b.setLinearDamping(PHYS.LIN); b.setAngularDamping(PHYS.ANG); b.setLinvel({ x: 0, y: 0, z: 0 }, false); b.setAngvel({ x: 0, y: 0, z: 0 }, false); } this.still = 9; } } }
  pose(i) { if (this.fly && this.fly.i === i) return this.fly.pose.slice(); const b = this.b[i], t = b.translation(), q = b.rotation(); return [t.x, t.y, t.z, q.x, q.y, q.z, q.w]; }
  poses() { return this.b.map((_, i) => this.pose(i)); }
  at(i, a) { const p = this.pose(i), r = rot(p.slice(3), a); return [p[0] + r[0], p[1] + r[1], p[2] + r[2]]; }
  // --- the finger
  hold(i, point) { const p = this.pose(i), a = rot(inv(p.slice(3)), [point[0] - p[0], point[1] - p[1], point[2] - p[2]]); this.grip = { i, a, t: point.slice(), y0: p[1], mv: [0, 0], sp: 0, F: FINGER.F, from: p }; this.force = [0, 0, 0]; }
  pull(dx, dz) { const g = this.grip; if (!g) return; g.t[0] += dx; g.t[2] += dz; g.mv[0] += dx; g.mv[1] += dz; }   // the mouse went so far, in the tower's metres
  drop() { this.grip = null; this.force = [0, 0, 0]; }
  tap(i, point, dir) { this.hold(i, point); Object.assign(this.grip, { tap: 0, dir, F: FINGER.TAP[2], t0: point.slice() }); }
  // the block is in the air, in his fingers: out of the world until it is let go. It goes out, up past the tower and in over the top by itself; from then on it goes where the hand goes (goal), flat
  // side: the way his right hand is, seen from him [x, z]: it goes round the tower on the side it came out at, not across his picture
  lift(i, side = null) {
    const p = this.pose(i); this.drop(); this.out = i; this.b[i].setEnabled(false); const P = this.poses(), T = topOf(P, i, this.Z), r = Math.hypot(p[0], p[2]) || 1, o = [p[0] / r, p[2] / r], h = this.Z[i][1]; let yaw = T.yaw; const a = Math.atan2(2 * (p[3] * p[5] + p[6] * p[4]), 1 - 2 * (p[3] ** 2 + p[4] ** 2)); while (yaw - a > Math.PI / 2) yaw -= Math.PI; while (a - yaw > Math.PI / 2) yaw += Math.PI;
    // the nearest free place to where it comes from
    let s = T.slots[0] || T.at, d = 9; for (const q of T.slots) { const e = Math.hypot(q[0] - p[0], q[1] - p[2]); if (e < d) { d = e; s = q; } }
    const w = side ? (p[0] * side[0] + p[2] * side[1] < -0.02 ? [-side[0], -side[1]] : side) : o;
    this.fly = { i, ph: 'up', t: 0, T, p0: p, o: [o[0] * 0.7 + w[0] * 0.6, o[1] * 0.7 + w[1] * 0.6], w, h, yaw, a0: a, goal: s.slice(), pos: s.slice(), vel: [0, 0], y: p[1], pose: p.slice(), tilt: [0, 0] };
  }
  steer(dx, dz) { const f = this.fly; if (!f || f.ph !== 'at') return; const g = f.goal, T = f.T; g[0] += dx; g[1] += dz; const x = g[0] - T.at[0], z = g[1] - T.at[1], c = Math.cos(T.yaw), s = Math.sin(T.yaw), m = CARRY.FAR + W * 0.35, u = clamp(x * c - z * s, -m, m), v = clamp(x * s + z * c, -CARRY.FAR, CARRY.FAR); g[0] = T.at[0] + u * c + v * s; g[1] = T.at[1] - u * s + v * c; }   // (never so far that it would fall beside the tower)
  // where it goes for the hand where it is: a free place draws it in the last bit
  place() { const f = this.fly, g = f.goal; let b = null, d = CARRY.SNAP; for (const q of f.T.slots) { const e = Math.hypot(q[0] - g[0], q[1] - g[1]); if (e < d) { d = e; b = q; } } if (!b) return g.slice(); const k = (d / CARRY.SNAP) ** 2; return [b[0] + (g[0] - b[0]) * k, b[1] + (g[1] - b[1]) * k]; }
  let() { const f = this.fly; if (f && f.ph === 'at') { f.ph = 'down'; f.t = 0; f.y0 = f.y; f.y1 = this.under() + f.h + CARRY.LET; } }
  // what is under it: so high is the wood it will lie on
  under() { const f = this.fly, q = { x: 0, y: Math.sin(f.yaw / 2), z: 0, w: Math.cos(f.yaw / 2) }, [l, h, w] = this.Z[f.i], y = f.T.y + 0.12, c = this.w.castShape({ x: f.pos[0], y, z: f.pos[1] }, q, { x: 0, y: -1, z: 0 }, new this.R.Cuboid(w - 0.0012, h, l - 0.001), 0, 1.5, true); const t = c ? c.time_of_impact ?? c.toi : 0.12; return y - h - t; }
  carry(dt) {
    const f = this.fly; if (!f) return; f.t += dt; const x0 = f.pos[0], z0 = f.pos[1]; let yaw = f.yaw;
    if (f.ph === 'up') {
      const k = clamp(f.t / CARRY.SEC, 0, 1), e = k * k * (3 - 2 * k), a = (1 - e) ** 3, b = 3 * (1 - e) ** 2 * e, c = 3 * (1 - e) * e * e, d = e ** 3, p = f.p0, o = f.o, W1 = f.w, g = f.goal, ty = f.T.y + f.h + CARRY.UP; f.pos = [a * p[0] + b * (p[0] + o[0] * 0.2) + c * (g[0] + W1[0] * 0.25) + d * g[0], a * p[2] + b * (p[2] + o[1] * 0.2) + c * (g[1] + W1[1] * 0.25) + d * g[1]]; f.y = a * p[1] + b * (p[1] + 0.01) + c * (ty + 0.07) + d * ty; yaw = f.a0 + (f.yaw - f.a0) * clamp((e - 0.25) / 0.6, 0, 1); if (k >= 1) { f.ph = 'at'; f.t = 0; }
    } else { const g = this.place(), q = 1 - Math.exp(-dt * CARRY.FOLLOW); f.pos = [f.pos[0] + (g[0] - f.pos[0]) * q, f.pos[1] + (g[1] - f.pos[1]) * q]; if (f.ph === 'at') f.y += (f.T.y + f.h + CARRY.UP - f.y) * q; else { const k = clamp(f.t / CARRY.DOWN, 0, 1); f.y = f.y0 + (f.y1 - f.y0) * k * k * (3 - 2 * k); } }
    // it hangs a little after the hand
    const kv = 1 - Math.exp(-dt * 14), vx = dt > 0 ? (f.pos[0] - x0) / dt : 0, vz = dt > 0 ? (f.pos[1] - z0) / dt : 0; f.vel[0] += (vx - f.vel[0]) * kv; f.vel[1] += (vz - f.vel[1]) * kv; const tk = f.ph === 'down' ? 1 - clamp(f.t / CARRY.DOWN, 0, 1) : 1, tx = clamp(f.vel[1] * 0.5, -0.16, 0.16) * tk, tz = clamp(-f.vel[0] * 0.5, -0.16, 0.16) * tk; f.tilt = [tx, tz];
    const hy = yaw / 2, qy = [0, Math.sin(hy), 0, Math.cos(hy)], qt = [tx / 2, 0, tz / 2, 1], n = Math.hypot(...qt); f.pose = [f.pos[0], f.y, f.pos[1], ...mul(qt.map((v) => v / n), qy)];
    if (f.ph === 'down' && f.t >= CARRY.DOWN) { this.fly = null; this.lay(f.i, f.pose, [f.vel[0] * 0.3, -0.05, f.vel[1] * 0.3]); this.laid = f.i; }
  }
  lay(i, p, v = [0, 0, 0]) { const b = this.b[i]; this.out = -1; b.setEnabled(true); b.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); b.setRotation({ x: p[3], y: p[4], z: p[5], w: p[6] }, true); b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); this.still = 0; }
  // does anything of wood touch it, and does it lie on the table
  touches(i) { let n = 0, t = false; this.w.contactPairsWith(this.c[i], (o) => { const j = this.by.get(o.handle); let k = 0; this.w.contactPair(this.c[i], o, (m) => { k += m.numContacts(); }); if (!k) return; if (j !== undefined) n++; else t = true; }); return { wood: n, table: t }; }
  // what presses on it, N: from this one hears whether it is loose
  load(i) { let f = 0; const y = this.b[i].translation().y; this.w.contactPairsWith(this.c[i], (o) => { const j = this.by.get(o.handle); if (j === undefined || this.b[j].translation().y < y + H * 0.5) return; this.w.contactPair(this.c[i], o, (m) => { for (let k = 0; k < m.numContacts(); k++) f += m.contactImpulse(k); }); }); return f / PHYS.DT; }
  // a knock at the table: everything is shoved a little, from the side it came from
  shake(dx, dz, k) { for (let i = 0; i < N; i++) if (i !== this.out) { const b = this.b[i], v = b.linvel(); b.wakeUp(); b.setLinvel({ x: v.x + dx * k, y: v.y + 0.02 * k, z: v.z + dz * k }, true); } this.still = 0; }
  finger(dt) {
    const g = this.grip; if (!g) return; const b = this.b[g.i], m = this.m[g.i], p = this.pose(g.i), r = rot(p.slice(3), g.a), at = [p[0] + r[0], p[1] + r[1], p[2] + r[2]], v = b.linvel(), w = b.angvel(), va = [v.x + w.y * r[2] - w.z * r[1], 0, v.z + w.x * r[1] - w.y * r[0]];
    if (g.tap != null) { g.tap += dt; const [d, s] = FINGER.TAP, k = Math.min(1, g.tap / s); g.t[0] = g.t0[0] + g.dir[0] * d * k; g.t[2] = g.t0[2] + g.dir[1] * d * k; if (g.tap > s * 2.2) { this.drop(); return; } }
    // how fast the hand goes: a jerk pulls harder and lifts
    { const s = Math.hypot(g.mv[0], g.mv[1]) / dt; g.mv[0] = g.mv[1] = 0; g.sp += (s - g.sp) * (1 - Math.exp(-dt * 22)); } const [J0, J1, JF, JU] = FINGER.JERK, J = g.tap != null ? 0 : clamp((g.sp - J0) / (J1 - J0), 0, 1); if (g.tap == null) g.F = FINGER.F + JF * J;
    // the mouse never gets further ahead than the finger can pull
    let ex = g.t[0] - at[0], ez = g.t[2] - at[2]; const e = Math.hypot(ex, ez), S = FINGER.F / FINGER.K * (1 + J); if (e > S) { ex *= S / e; ez *= S / e; g.t[0] = at[0] + ex; g.t[2] = at[2] + ez; }
    const q = 1 + (FINGER.C * dt + FINGER.K * dt * dt) / m; let fx = (FINGER.K * (ex - va[0] * dt) - FINGER.C * va[0]) / q, fz = (FINGER.K * (ez - va[2] * dt) - FINGER.C * va[2]) / q; const f = Math.hypot(fx, fz); if (f > g.F) { fx *= g.F / f; fz *= g.F / f; }
    this.force = [fx, 0, fz]; if (f > 0.02) b.wakeUp(); b.applyImpulseAtPoint({ x: fx * dt, y: JU * J * Math.min(1, f / 1.5) * dt, z: fz * dt }, { x: at[0], y: at[1], z: at[2] }, false);
    if (g.tap != null) return;
    // what has come out of the tower would tip over its edge: fingers keep it level and carry it, as much as fingers do. In the tower the wood does that by itself, so nothing is done there
    const o = clamp((Math.hypot(p[0] - g.from[0], p[2] - g.from[2]) - L * 0.3) / (L * 0.2), 0, 1); if (o > 0) {
      const up = rot(p.slice(3), [0, 1, 0]), I = m * L * L / 12, kt = 1.1, ct = 0.012, lim = FINGER.LEVEL * o; let tx = kt * up[2] - ct * w.x, tz = -kt * up[0] - ct * w.z; const qt = 1 + (ct * dt + kt * dt * dt) / I; tx = clamp(tx / qt, -lim, lim); tz = clamp(tz / qt, -lim, lim); b.applyTorqueImpulse({ x: tx * dt, y: 0, z: tz * dt }, false);
      const fy = clamp((160 * (g.y0 - p[1] - v.y * dt) - 4 * v.y) / (1 + (4 * dt + 160 * dt * dt) / m), 0, FINGER.HOLD) * o; b.applyImpulse({ x: 0, y: fy * dt, z: 0 }, false);
    }
  }
  step1() {
    const dt = PHYS.DT; this.finger(dt); this.w.step(this.eq); this.T += dt;
    this.eq.drainCollisionEvents((a, b, on) => { if (!on) return; const i = this.by.get(a), j = this.by.get(b), k = i !== undefined ? i : j; if (k === undefined) return; const A = i !== undefined ? this.b[i].linvel() : { x: 0, y: 0, z: 0 }, B = j !== undefined ? this.b[j].linvel() : { x: 0, y: 0, z: 0 }, s = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z); if (s > 0.06 && this.hits.length < 60) { const t = this.b[k].translation(); this.hits.push([s, t.x, t.y, t.z, i !== undefined && j !== undefined ? 1 : 0]); } });
    let vm = 0; for (let i = 0; i < N; i++) { if (i === this.out) continue; const b = this.b[i]; if (b.isSleeping()) continue; const v = b.linvel(), w = b.angvel(); vm = Math.max(vm, Math.hypot(v.x, v.y, v.z), 0.04 * Math.hypot(w.x, w.y, w.z)); } this.vm = vm; this.still = vm < 0.004 ? this.still + dt : 0;
  }
  get asleep() { return !this.grip && this.b.every((b, i) => i === this.out || b.isSleeping()); }
  // so much time went by. most: how many steps a slow picture may ask for
  step(dt, most = 14) { if (this.settling > 0) { this.settle(); return 0; } this.carry(dt); if (this.asleep) { this.acc = 0; this.still += dt; return 0; } this.acc = Math.min(this.acc + dt, most * PHYS.DT); let n = 0; while (this.acc >= PHYS.DT) { this.acc -= PHYS.DT; this.step1(); n++; } return n; }
  // which have come down that nobody holds: far below where they were, or on the table. was: the poses when the turn began; mine: the block of the turn
  fallen(was, mine = -1) { const o = []; for (let i = 0; i < N; i++) { if (i === mine || i === this.out) continue; const y = this.b[i].translation().y; if (was[i][1] - y > H * 2.6 || (y < H * 0.75 && was[i][1] > H * 1.2)) o.push(i); } return o; }
  get storeys() { return storeys(this.poses(), this.out); }
}
