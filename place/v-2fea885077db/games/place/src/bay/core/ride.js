// ON THE RED PLANE'S WING (his 29 Dec: "technically possible to jump on a plane"): he jumps at it (or E) while it stands or rolls and sits on its upper wing, one on each side, two at most; it flies as ever, nobody's bet or clock knows of him.
// When it flies off it tips him off (Space: whenever he likes); he falls a beat, a parachute opens, W A S D steer it a little; he comes down on the ground, in the sea (it puts him ashore, main.js), or on a roof, from which he hops to the nearest ground one can walk away from.
// All of it is a `path` of his body (walk.js, `fly`), so whatever keeps off somebody who is carried keeps off him too. The plane's look says where the wing is: place.plane = { group, P, N, sail() } (games/plane/look.js).
// Friends: the word in a pose's `hold`: WING (x: the side; y z: nothing), FALL, CHUTE (x y z his feet). read() turns it into what core/friends.js draws.
import * as THREE from 'three';
import { LEGS } from './walk.js';
import { roomy } from '../../unstuck.js';
import { canopyGeo, cloth } from '../games/plane/things.js';
export const WING = 10, FALL = 11, CHUTE = 12;
export const RIDE = { x: 1.12, y: 1.9, z: 0.6, eye: 0.76, neck: 0.2, up: 0.42, tip: [0.5, 0.5, 0.55, 0.42], free: 0.85, small: 4.5, sink: [3.4, 5.4], steer: 4.6, near: 2.3, wide: 2.6, far: 46, mid: [-1.5, 19.7], cool: 1.2, chute: 3.3 };   // m, s, m/s: the seat on the wing (the plane's own frame), how high his eyes are over it, how far before his neck, s till he sits; s after it went, by how it goes; s of falling; lower than so many m: no parachute; the slowest and the quickest way down; how near one has to jump; m from the bay's middle: from there the wind blows home
const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u), wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class Ride {
  // o: { place, me, scene, cam, renderer, line(), friends(), him(): his own body, busy(): on hands and knees, sound, shake(k), t }
  constructor(o) { Object.assign(this, o); this.st = null; this.cool = 0; this.rigs = new Map(); this.v = new V3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.T = 0; this.use = { id: 'plane', at: [0, -99, 0], r: 3.5, word: 'bay_wing', go: () => this.board() }; o.place.ride = this; (o.place.uses = o.place.uses || []).push(this.use); }
  get W() { return this.place.plane; } get on() { return !!this.st && this.me.path === this.path; } get wing() { return this.on && this.st.k === 'wing'; }
  // ---- getting on
  open() { const W = this.W; return !!W && W.P.k > 0.95 && W.P.y < 3 && W.N.ph !== 'gone' && !this.me.path && this.cool <= 0 && !(this.busy && this.busy()); }
  taken() { const L = []; for (const p of this.line().people.values()) if (p.id !== this.line().me.id) { const o = this.line().at(p.id); if (o && o.hold === WING) L.push([o.side, p.id]); } return L; }
  side(want) { const L = this.taken().map((q) => q[0]); return !L.includes(want) ? want : !L.includes(-want) ? -want : 0; }
  // the plane's look asks before it knocks him over: along, side: where he is in the plane's frame
  jumped(b, along, side) { return !b.on && !b.wet && Math.abs(along) < RIDE.near && Math.abs(side) < RIDE.wide && this.open() && this.board(side); }
  board(side) {
    if (!this.open()) return false; const me = this.me, W = this.W; if (side === undefined) { W.group.updateWorldMatrix(true, false); side = W.group.worldToLocal(this.v.set(me.x, me.y, me.z)).x; } const s = this.side(side < 0 ? -1 : 1); if (!s) return false;
    this.st = { k: 'wing', side: s, t: 0, from: [me.x, me.y, me.z], yaw: null, let: false, flew: false, r: W.N.r, was: null, vel: new V3() }; me.path = this.path = { fly: (h, k) => this.fly(h, k), done() {}, pose: () => this.pose(), get word() { return this.say; }, say: '' }; me.vx = me.vy = me.vz = me.v = 0; me.on = me.wet = false; this.sound('land'); this.warm(); return true;
  }
  // ---- every small step of his body
  fly(h, k) { const s = this.st; s.t += h; this.T += h; if (s.k === 'wing') this.sit(h, k); else if (s.k === 'roof') this.roof(h); else this.air(h, k); }
  seat(side, y = RIDE.y + RIDE.eye) { this.W.group.updateWorldMatrix(true, false); return this.v.set(side * RIDE.x, y, RIDE.z).applyMatrix4(this.W.group.matrixWorld); }
  sit(h, k) {
    const s = this.st, me = this.me, W = this.W; W.sail(); const n = W.N, P = W.P;
    for (const [side, id] of this.taken()) if (side === s.side && id < this.line().me.id) { const o = this.side(-s.side); if (o === -s.side) { s.side = o; s.from = [me.x, me.y, me.z]; s.t = 0; } else { this.stepOff(); return; } }   // (two at the same moment: the other one keeps the place)
    if (n.ph === 'fly') s.flew = true; const over = (n.ph === 'gone' && s.flew && n.a > RIDE.tip[W.how()]) || (n.ph === 'gone' && !s.flew && n.a > RIDE.tip[1]) || (s.flew && n.ph === 'bet') || P.k < 0.5; if (over) { this.tip(true); return; }
    const u = clamp(s.t / RIDE.up), e = ease(u), p = this.seat(s.side); p.y -= LEGS.eye; const x = s.from[0] + (p.x - s.from[0]) * e, y = s.from[1] + (p.y - s.from[1]) * e + Math.sin(u * Math.PI) * 0.3, z = s.from[2] + (p.z - s.from[2]) * e;
    if (s.was && h > 0) { s.vel.x += ((p.x - s.was[0]) / h - s.vel.x) * Math.min(1, h * 12); s.vel.z += ((p.z - s.was[2]) / h - s.vel.z) * Math.min(1, h * 12); } s.was = [p.x, p.y, p.z]; me.x = x; me.y = y; me.z = z; me.v = 0; me.on = false;
    if (s.yaw !== null) me.yaw += wrap(P.yaw - s.yaw); s.yaw = P.yaw; if (u < 1) { me.yaw += wrap(P.yaw - me.yaw) * Math.min(1, h * 9); me.pitch += (-0.12 - me.pitch) * Math.min(1, h * 6); }
    const wob = n.ph === 'gone' ? clamp(n.a * 4) : 0, rel = Math.cos(me.yaw - P.yaw), bank = Math.sin(P.roll) * 0.36 * rel; me.roll = (me.roll || 0) + (bank + wob * Math.sin(this.T * 23) * 0.16 - (me.roll || 0)) * Math.min(1, h * (wob ? 30 : 8)); if (wob) this.shake(0.45 * wob);
    if (!k.jump) s.let = true; this.path.say = s.t < 6 ? `<span class="cap">Space</span> ${this.t('bay_wingoff')}` : ''; if (k.jump && s.let && u >= 1) { if (P.y < 1.6 && n.ph === 'bet') this.stepOff(); else this.tip(false); }
  }
  // it stands on the strip: he climbs down behind the wings (nobody falls through them)
  stepOff() {
    const me = this.me, g = this.W.group; g.updateWorldMatrix(true, false); for (const z of [-2.7, 2.9, -3.3]) for (const x of [0.8, -0.8, 1.4, -1.4]) { const p = this.v.set(x * this.st.side, 0, z).applyMatrix4(g.matrixWorld), f = this.place.floorAt(p.x, p.z, p.y + 0.3); if (!f || f.kind !== 'ground' || this.place.blocked(p.x, p.z, f.y, LEGS.r)) continue; const to = [p.x, f.y + me.sink, p.z]; this.end(); me.carry({ points: [['me'], to], secs: 0.55, arc: 0.5, look: false }); return; } this.tip(false);
  }
  tip(thrown) {
    const s = this.st, me = this.me, l = Math.hypot(s.vel.x, s.vel.z) || 1, v = Math.min(8, l) / l * (thrown ? 0.75 : 0.6), c = Math.cos(this.W.P.yaw), n = Math.sin(this.W.P.yaw), out = s.side * (thrown ? 1.6 : 2.6); me.vx = s.vel.x * v + c * out; me.vz = s.vel.z * v - n * out; me.vy = thrown ? 1.5 : 3; this.learn(1e9); const L = this.under();
    Object.assign(s, { k: 'fall', t: 0, small: me.y - L.y < RIDE.small, spin: s.side * (thrown ? 1 : 0.5), high: me.y - L.y }); this.path.say = ''; this.sound('plane_gone'); if (thrown) this.shake(0.7); this.line().ask({ k: 'cue', key: `ride:${this.line().me.id}:${this.W.N.r}`, what: 'look', s: 0.6, at: [me.x, me.y, me.z].map((q) => Math.round(q * 10) / 10) });
  }
  air(h, k) {
    const s = this.st, me = this.me, open = s.k === 'chute', gap = me.y - this.under().y;
    if (!open) { me.vy = Math.max(-15, me.vy - LEGS.g * h); const a = Math.exp(-h * 0.25); me.vx *= a; me.vz *= a; me.roll = (me.roll || 0) + ((s.small ? 0.1 : 0.55) * s.spin * Math.sin(Math.min(2.6, s.t * 3.4)) - (me.roll || 0)) * Math.min(1, h * 9);
      if (!s.small && (s.t > RIDE.free || (s.t > 0.3 && gap < 4))) { s.k = 'chute'; s.t = 0; s.spin *= 0.5; s.sink = clamp(gap / 8, ...RIDE.sink); this.sound('plane_chute'); this.shake(0.75); } }
    else { const jerk = s.t < 0.22 ? 1.6 : -s.sink, S = Math.sin(me.yaw), C = Math.cos(me.yaw); me.vy += (jerk - me.vy) * (1 - Math.exp(-h * (s.t < 0.22 ? 16 : 3.2)));
      const l = Math.hypot(k.f, k.r) || 1, dx = me.x - RIDE.mid[0], dz = me.z - RIDE.mid[1], d = Math.hypot(dx, dz), home = clamp((d - RIDE.far) / 8) * 7, tx = (S * k.f - C * k.r) / l * RIDE.steer + 0.4 - dx / (d || 1) * home, tz = (C * k.f + S * k.r) / l * RIDE.steer + 0.3 - dz / (d || 1) * home, a = 1 - Math.exp(-h * 1.1); me.vx += (tx - me.vx) * a; me.vz += (tz - me.vz) * a;
      const f = clamp((me.vx * C - me.vz * S) / 6, -1, 1); me.roll = s.spin * 0.5 * Math.exp(-s.t * 0.9) * Math.cos(s.t * 3.1) + f * 0.07 + Math.sin(this.T * 1.3) * 0.025; }
    // a wall in his way: along it down
    if (this.wall()) { me.vx *= Math.exp(-h * 14); me.vz *= Math.exp(-h * 14); } else { me.x += me.vx * h; me.z += me.vz * h; } me.y += me.vy * h; me.v = Math.hypot(me.vx, me.vz); const L = this.under(); if (me.y <= L.y && me.vy < 0) this.touch(L);
  }
  // ---- what is under him: { y, sea, floor: one can stand there as it is }
  // every still surface that is seen, in squares of 1 m by its triangles, so that a look down costs nothing: made a little a picture while he sits on the wing, once (and again when more of the town has been built)
  solids() { const L = [], skip = [this.W.group.parent, this.place.sockets && this.place.sockets.bingo, ...[...this.rigs.values()].map((r) => r.g)]; this.scene.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.attributes.position || [].concat(o.material).some((m) => m.transparent || m.isShaderMaterial || m.side === THREE.BackSide)) return; for (let q = o; q; q = q.parent) if (skip.includes(q) || q.isCamera) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 300) L.push(o); }); return L; }
  *look() {
    const L = this.solids(); if (this.map && this.map.n === L.length) return; const M = { n: L.length, sink: this.me.sink, cells: new Map(), T: [] }, R = 74, a = new V3(), b = new V3(), c = new V3(); let k = 0;
    for (const o of L) { o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, m = o.matrixWorld; for (let i = 0; i + 2 < n; i += 3) {
      if (!(++k % 1500)) yield; a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m); if (Math.max(a.y, b.y, c.y) < -0.2 - M.sink || Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) < 4e-4 || Math.hypot(a.x - RIDE.mid[0], a.z - RIDE.mid[1]) > R) continue;
      const at = M.T.length; M.T.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let x = Math.floor(Math.min(a.x, b.x, c.x)), X = Math.floor(Math.max(a.x, b.x, c.x)); x <= X; x++) for (let z = Math.floor(Math.min(a.z, b.z, c.z)), Z = Math.floor(Math.max(a.z, b.z, c.z)); z <= Z; z++) { const q = x * 1000 + z, l = M.cells.get(q); if (l) l.push(at); else M.cells.set(q, [at]); } } }
    this.map = M;
  }
  learn(ms) { if (!this.job) this.job = this.look(); const t = performance.now(); while (performance.now() - t < ms) if (this.job.next().done) { this.job = this.look(); return true; } return false; }
  // the highest surface at (x, z) that isn't over y, or null
  top(x, z, y) { const M = this.map, l = M && M.cells.get(Math.floor(x) * 1000 + Math.floor(z)); if (!l) return null; const T = M.T, d = this.me.sink - M.sink; y += d; let best = null; for (const i of l) { const ax = T[i], az = T[i + 2], bx = T[i + 3] - ax, bz = T[i + 5] - az, cx = T[i + 6] - ax, cz = T[i + 8] - az, px = x - ax, pz = z - az, D = bx * cz - bz * cx, u = (px * cz - pz * cx) / D, v = (bx * pz - bz * px) / D; if (u < 0 || v < 0 || u + v > 1) continue; const h = T[i + 1] + u * (T[i + 4] - T[i + 1]) + v * (T[i + 7] - T[i + 1]); if (h <= y && (best === null || h > best)) best = h; } return best === null ? null : best - d; }
  under() {
    const me = this.me, f = this.place.floorAt(me.x, me.z, me.y + 0.2), s = this.place.floorAt(me.x, me.z, 0.2 - me.sink), sea = s && s.kind === 'water' ? s.y : -0.26 - me.sink, top = this.top(me.x, me.z, me.y + 0.9), gy = f && f.kind !== 'water' ? f.y : -99, ty = top !== null && top > sea + 0.12 ? top : -99, y = Math.max(gy, ty, sea);
    return { y, sea: y === sea, floor: gy > -99 && y - gy < 0.4 ? gy : null };
  }
  wall() { const me = this.me, v = Math.hypot(me.vx, me.vz); if (v < 0.2) return false; const t = this.top(me.x + me.vx / v * 0.5, me.z + me.vz / v * 0.5, me.y + 1.7), here = this.top(me.x, me.z, me.y + 1.7); return t !== null && t > me.y + 0.6 && !(here !== null && here > me.y + 0.6); }   // (already inside of something: out of it whichever way)
  touch(L) {
    const me = this.me, s = this.st, P = this.place; if (L.sea) { const b = this.nearest(me.x, me.z, 3 - me.sink); me.y = L.y - 0.05; if (b) { me.prev = me.last = [b[0], b[1] + me.sink, b[2]]; } const vy = me.vy; this.end(); me.vy = Math.max(-6, vy); if (!P.floorAt(me.x, me.z, me.y)) me.wet = true; return; }
    me.y = L.y; if (L.floor !== null && this.good(me.x, me.z, L.floor)) { me.y = L.floor; this.end(); me.on = true; me.landed = 4; this.shake(0.25); return; }
    Object.assign(s, { k: 'roof', t: 0, y: L.y }); me.vx = me.vy = me.vz = me.v = 0; me.landed = 4; this.shake(0.3);
  }
  // on a roof, a tree, the mammoth: he finds his feet, then a hop down
  roof() { const s = this.st, me = this.me; me.y = s.y - Math.sin(clamp(s.t / 0.4) * Math.PI) * 0.35; me.roll = (me.roll || 0) * 0.9; if (s.t < 0.75) return; const b = this.nearest(me.x, me.z, me.y + 0.3) || this.place.start.at; me.y = s.y; this.end(); const d = Math.hypot(b[0] - me.x, b[2] - me.z); me.carry({ points: [['me'], [b[0], b[1] + me.sink, b[2]]], secs: clamp(0.5 + d / 9 + Math.abs(me.y - b[1]) / 14, 0.7, 2.6), arc: 0.9 + d * 0.06 }); }
  good(x, z, y) { const P = this.place, stand = (X, Z, Y) => { const f = P.floorAt(X, Z, Y + 0.3); return f && f.kind !== 'water' && Math.abs(f.y - Y) < 0.5 && !P.blocked(X, Z, f.y, LEGS.r) ? f.y : null; }; return !P.blocked(x, z, y, 0.32) && stand(x, z, y) !== null && roomy(x, z, y, stand, 500); }
  // the nearest ground under the open sky, not over y, that one can walk away from
  nearest(x, z, y) { const P = this.place; for (let r = 0.4; r < 75; r += 0.45 + r * 0.05) { const n = Math.min(40, Math.ceil(r * 7)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, f = P.floorAt(X, Z, y); if (!f || f.kind !== 'ground' || !this.good(X, Z, f.y)) continue; const t = this.top(X, Z, f.y + 45); if (t === null || t < f.y + 0.6) return [X, f.y, Z]; } } return null; }
  end() { const me = this.me; if (me.path === this.path) me.path = null; this.st = null; me.roll = 0; this.cool = RIDE.cool; }

  // ---- told to the friends, and told back
  pose() { const me = this.me, s = this.st, o = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, go: 0, hold: 0 }; if (s) { if (s.k === 'wing') { o.x = s.side; o.y = o.z = 0; o.yaw = me.yaw - this.W.P.yaw; o.hold = WING; } else if (s.k !== 'roof') o.hold = s.k === 'chute' ? CHUTE : FALL; } return o; }
  read(id, o) {
    if (!o || !(o.hold >= WING && o.hold <= CHUTE)) return o; if (o.hold === WING) { const W = this.W; if (!W) return o; const s = o.x < 0 ? -1 : 1, p = this.seat(s); return { ...o, side: s, x: p.x, y: p.y - LEGS.eye, z: p.z, yaw: o.yaw + W.P.yaw, deck: this.onWing(s, o.yaw, o.pitch) }; }
    const r = this.rig(id); return { ...o, deck: { on: r.g, x: 0, y: 0, z: 0, yaw: 0, pitch: o.pitch, go: 0, brace: o.hold === FALL ? 1 : 0, sit: o.hold === CHUTE ? { kind: 'seat', x: 0, y: 0, z: 0, yaw: 0, h: 0.62, table: 0.9, cards: 0 } : null } };
  }
  onWing(s, yaw, pitch) { const y = RIDE.y - 0.49, z = RIDE.z - RIDE.neck; return { on: this.W.group, x: s * RIDE.x, y, z, yaw, pitch, go: 0, sit: { kind: 'seat', x: s * RIDE.x, y, z, yaw: 0, h: 0.49, table: 0.56, cards: 0 } }; }
  // a parachute and who hangs in it
  rig(id) { let r = this.rigs.get(id); if (!r) { const g = new THREE.Group(), c = new THREE.Mesh(canopyGeo(), cloth()); g.rotation.order = 'YXZ'; c.scale.setScalar(RIDE.chute); c.position.y = 1.32 + RIDE.chute * 0.6; c.visible = false; c.frustumCulled = false; g.add(c); this.scene.add(g); this.rigs.set(id, r = { g, c, t: 0 }); } return r; }
  warm() { const r = this.rig('me'); if (this.warmed) return; this.warmed = true; r.c.visible = true; try { this.renderer.compile(r.g, this.cam, this.scene); } catch { /* the first picture does it */ } r.c.visible = false; }
  hang(r, o, k, dt, roll = null) { // k: 'fall' | 'chute' | null
    r.c.visible = k === 'chute'; r.t = k === r.k ? r.t + dt : 0; r.k = k; if (!k) return; r.g.position.set(o.x, o.y, o.z); if (k === 'fall') r.g.rotation.set(Math.sin(Math.min(2.4, r.t * 3)) * 0.9, o.yaw, Math.sin(Math.min(3, r.t * 3.4)) * 0.8); else { r.g.rotation.set(Math.sin(r.t * 1.7) * 0.07 * Math.exp(-r.t * 0.1), o.yaw, roll === null ? Math.cos(r.t * 3.1) * 0.35 * Math.exp(-r.t * 0.9) + Math.sin(r.t * 1.3) * 0.05 : -roll); const b = clamp(r.t / 0.28), s = RIDE.chute; r.c.scale.set(s * (0.25 + 0.75 * b), s * (1.25 - 0.25 * b), s * (0.25 + 0.75 * b)); }
  }
  // once a picture, before the friends are drawn
  frame(dt) {
    if (this.wing && this.st.t > 0.6 && !this.known) this.known = this.learn(2); else if (!this.wing) this.known = false;
    this.cool = Math.max(0, this.cool - dt); if (this.st && !this.on) { this.st = null; this.me.roll = 0; this.cool = RIDE.cool; }   /* (something else took him: hurt, a seat) */ const W = this.W, near = this.open() && this.side(1); if (near) { W.group.updateWorldMatrix(true, false); const p = this.v.setFromMatrixPosition(W.group.matrixWorld); this.use.at = [p.x, p.y + this.me.sink, p.z]; } else this.use.at[1] = -99;
    for (const [id, r] of this.rigs) { if (id === 'me') continue; const o = this.line().people.has(id) ? this.line().at(id) : null; this.hang(r, o, o && o.hold === CHUTE ? 'chute' : o && o.hold === FALL ? 'fall' : null, dt); if (!this.line().people.has(id)) { r.g.removeFromParent(); this.rigs.delete(id); } }
  }
  // and after his arms (held/bay.js): his own legs over the edge of the wing, under the parachute, nothing else of him (looking to the side he would see into his own collar)
  after(dt) {
    const s = this.on ? this.st : null, k = s && (s.k === 'chute' ? 'chute' : s.k === 'fall' ? 'fall' : null), own = s || this.worn ? this.him() : null; if (this.rigs.has('me')) this.hang(this.rigs.get('me'), this.me, k, dt, this.me.roll || 0); if (!own) return;
    if (s && (s.k === 'wing' ? s.t > RIDE.up * 0.8 : s.k === 'chute')) { const w = s.k === 'wing', me = this.me, D = w ? this.onWing(s.side, me.yaw - this.W.P.yaw, me.pitch) : { on: this.rig('me').g, x: 0, y: 0, z: -RIDE.neck, yaw: 0, pitch: me.pitch, go: 0, sit: { kind: 'seat', x: 0, y: 0, z: -RIDE.neck, yaw: 0, h: 0.62, table: 0.9, cards: 0 } }; if (own.root.parent !== D.on) { this.wear(own, D.on); own.b.fresh = true; } own.bare = false; own.legsOnly = true; own.move(dt, D, () => D.y, D.sit); own.show(true); own.shadow.visible = own.shadow2.visible = false; }
    else if (this.worn) { this.wear(own, null); own.legsOnly = false; own.show(false); own.b.fresh = true; }
  }
  wear(own, on) { (on || this.scene).add(own.root); this.worn = !!on; own.root.traverse((q) => { if (q.isSkinnedMesh) { q.bindMode = on ? 'detached' : 'attached'; if (on) q.bindMatrixInverse.copy(q.bindMatrix).invert(); } }); }
}
