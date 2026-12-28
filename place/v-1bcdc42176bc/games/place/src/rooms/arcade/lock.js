// THE LOCK BEHIND THE MAMMOTH'S PICTURE, as numbers (its look: sef.js, what it opens: kod.js): where rings and handle are, how a hand on the mouse turns them, where that hand is. Pure: the check drives it with a made-up mouse.
// Its own metres: x to the right as one looks at it, y up, z toward who looks; 0 is the rock at the back of the hole.
import * as THREE from 'three';
import { R, M_OF, wrist, NAME } from './lock-grip.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), PI = Math.PI;
export { R };
export const STEP = PI / 3, RY = 0.085, RW = 0.088, ringX = (i) => (i - 1.5) * 0.0985, BAR = { y: -0.165, z: 0.016, L: 0.064, A: 0.61, half: 0.115 };   // (the handle's pivot, its arms, how far it swings either way)
export const barAt = (h, o = [0, 0]) => { const a = BAR.A * (1 - 2 * h); o[0] = BAR.y + BAR.L * Math.sin(a); o[1] = BAR.z + BAR.L * Math.cos(a); return o; };
export const signOf = (a) => ((Math.round(a / STEP) % 6) + 6) % 6;
export const near = (a, v) => a + Math.atan2(Math.sin(v * STEP - a), Math.cos(v * STEP - a));   // the angle nearest to a with sign v in front
const PX = 0.00062, LOW = -0.06, HIGH = 0.002, RE = 0.13, CLICK = [0.28, 6];   // m a dot of the mouse; how far below and above a ring's middle his fingers go with it, then they take it anew (s); a click: this short, this still
export class Lock {
  // on: { turn(i, v), pull(), stone(k), clack(), stuck(): are rings and handle stuck fast now }
  constructor(on) { this.on = on; this.a = [0, 0, 0, 0]; this.h = 0; this.hv = 0; this.reset(); }
  reset() { this.x = 0.02; this.y = RY - 0.13; this.g = null; this.was = false; this.lift = 1; this.b = 0; this.fx = this.x; this.fy = this.y; this.hot = -1; }
  under() { if (Math.abs(this.y - RY) < 0.085) for (let i = 0; i < 4; i++) if (Math.abs(this.x - ringX(i)) < 0.0495) return i; return Math.abs(this.x) < 0.14 && this.y < RY - 0.13 && this.y > -0.26 ? 4 : -1; }
  // his hand. i: { dx, dy, down }; r: the rings as everybody has them (kod.js), now: is the handle held down by what it set going
  step(dt, i, r, held) {
    const G = this.g, dy = -i.dy * PX, dx = i.dx * PX;
    if (!G) { this.x = clamp(this.x + dx, -0.17, 0.17); this.y = clamp(this.y + dy, -0.21, 0.16); this.hot = this.under(); if (i.down && !this.was && this.hot >= 0) this.g = this.hot < 4 ? { i: this.hot, want: this.a[this.hot], dots: 0, t: 0, re: 0, y: clamp(this.y - RY, LOW, HIGH), said: this.a[this.hot] } : { i: 4, want: this.h, dots: 0, t: 0, y: this.y }; }
    else if (G.i < 4) {
      G.t += dt; G.dots += Math.abs(i.dy); const stuck = this.on.stuck(), v0 = near(this.a[G.i], r[G.i]); G.want += dy * 1.15 / R; if (stuck) G.want = v0 + clamp(G.want - v0, -0.05, 0.05);
      if (G.re > 0) { G.re -= dt; const to = G.want > this.a[G.i] ? LOW + 0.004 : HIGH - 0.004; G.y += (to - G.y) * (1 - Math.exp(-dt * 26)); }   // (over the end of his reach: the fingers come off, go back and take it again)
      else if (this.lift < 0.12) { let d = clamp(G.want - this.a[G.i], -dt * 9, dt * 9); const y = R * Math.sin(Math.asin(clamp(G.y / R, -1, 1)) + d); if ((y > HIGH || y < LOW) && Math.abs(G.want - this.a[G.i]) > 0.02) G.re = RE; else { this.a[G.i] += d; G.y = y; if (Math.abs(this.a[G.i] - G.said) > STEP * 0.42) { G.said = this.a[G.i]; this.on.stone(Math.min(1, Math.abs(d) / dt / 6)); } } }
      this.x += (ringX(G.i) - this.x) * (1 - Math.exp(-dt * 18)); this.y = RY + G.y;
      if (!i.down) { let w = G.want; if (!stuck && G.t < CLICK[0] && G.dots < CLICK[1]) w = v0 + (G.y > 0.025 ? -STEP : STEP); const v = signOf(w); if (!stuck) { this.last = { i: G.i, a: Math.round(w / STEP) * STEP, t: 0 }; if (v !== r[G.i]) this.on.turn(G.i, v); } this.g = null; }
    } else {
      G.t += dt; G.dots += Math.abs(i.dy); if (!i.down && !G.go && G.t < CLICK[0] && G.dots < CLICK[1]) G.go = 1; if (G.go) G.want = Math.min(1, G.want + dt * 3.4); else G.want = clamp(G.want - dy * 0.98 / (2 * BAR.L * Math.sin(BAR.A)), 0, 1); if (this.on.stuck() && !held) G.want = Math.min(G.want, 0.08);
      if (this.lift < 0.12) { this.h = Math.min(G.want, this.h + dt * 5); this.hv = 0; } this.x += (clamp(this.x, -0.045, 0.045) - this.x) * (1 - Math.exp(-dt * 18));
      if (this.h > 0.985 && !G.done) { G.done = 1; G.at = G.t; this.on.pull(); }
      this.y = barAt(this.h)[0]; if ((!i.down && !G.go) || (G.done && G.t - G.at > 0.3)) this.g = null;
    }
    this.was = !!i.down; const g = this.g, k = 1 - Math.exp(-dt * 24); this.lift += ((g && !(g.re > 0) ? 0 : g ? 0.35 : 1) - this.lift) * (1 - Math.exp(-dt * (g ? 34 : 14))); if (g && !(g.re > 0) && this.lift < 0.1) this.lift = Math.max(0, this.lift - dt * 2); this.b += ((g ? g.i === 4 : this.hot === 4) - this.b) * k; this.fx = g ? this.x : this.fx + (this.x - this.fx) * k; this.fy = g ? this.y : this.fy + (this.y - this.fy) * k;
  }
  // what nobody holds comes to rest: rings with their sign in front, the handle up, or down while what it set going goes on. mine: the ring in his own hand, 4 the handle, else -1
  rest(dt, r, down, mine) {
    for (let i = 0; i < 4; i++) { if (i === mine) continue; const L = this.last && this.last.i === i ? this.last : null; if (L && (L.t += dt) > 0.7) this.last = null; const to = L ? L.a : near(this.a[i], r[i]), d = to - this.a[i], s = Math.sign(d) * Math.min(Math.abs(d), dt * Math.min(9, 1.2 + 9 * Math.abs(d))); this.a[i] += s; if (Math.abs(d) > 0.02 && Math.abs(d - s) <= 0.02) this.on.clack(i); if (Math.abs(this.a[i]) > 60) this.a[i] %= PI * 2; }
    if (mine !== 4) { const n = Math.max(1, Math.ceil(dt / 0.02)), q = dt / n; for (let i = 0; i < n; i++) { this.hv += ((down - this.h) * 260 - this.hv * 17) * q; this.h = clamp(this.h + this.hv * q, 0, 1.0); } }
  }
  say() { const g = this.g; return [this.fx, this.fy, this.lift, this.b, g ? g.i : -1, g && g.i < 4 ? this.a[g.i] : 0, this.h].map((v) => Math.round(v * 1000) / 1000); }
}
const TURN = 0.5, UPW = 0.06;
// where the right hand is for a finger at x y, lift 0 (on it) .. 1 (off it), b 0 a ring .. 1 the handle, its size k. o: { W, Z, Y } in the lock's metres, shape
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _w = new THREE.Vector3(), V3 = THREE.Vector3;
const A = { W: new V3(), Z: new V3(), Y: new V3() }, B = { W: new V3(), Z: new V3(), Y: new V3() }, one = (what, k, o) => { const e = _m.multiplyMatrices(_r, _m.copy(M_OF(what)).setPosition(wrist(what, k, _w))).elements; o.Y.set(e[4], e[5], e[6]); o.Z.set(e[8], e[9], e[10]); o.W.set(e[12], e[13], e[14]); return o; };
export function handAt(s, k, h, o) {
  const [x, y, lift, b] = s, t = clamp((y - RY) / R, -0.76, 0.3), th = Math.asin(t), q0 = th * TURN - UPW; _r.makeRotationX(-q0); one('ring', k, A); A.W.x += x; A.W.y += R * (Math.sin(th) - Math.sin(q0)); A.W.z += R * (Math.cos(th) - Math.cos(q0));   /* (his fingertips roll on the ring: the hand turns with it only in part) */
  A.W.y += RY + Math.min(0, y - RY + 0.76 * R); A.W.z += 0.034 * lift + 0.05 * clamp((RY - 0.09 - y) / 0.06, 0, 1) * lift;
  const q = barAt(h); _r.identity(); one('bar', k, B); B.W.x += clamp(x, -0.045, 0.045); B.W.y += q[0] + 0.022 * lift; B.W.z += q[1] + 0.055 * lift; const u = b * b * (3 - 2 * b);
  o.W.lerpVectors(A.W, B.W, u); o.Z.lerpVectors(A.Z, B.Z, u).normalize(); o.Y.lerpVectors(A.Y, B.Y, u); o.Y.addScaledVector(o.Z, -o.Y.dot(o.Z)).normalize(); o.shape = b > 0.5 ? (lift < 0.3 ? NAME.bar : 'open') : NAME.ring; return o;
}
// a body's right hand there (people/gait.js asks for it): M: the lock's own metres to the house's
export function armTo(b, s, h, M, g, o) { handAt(s, b.B.handScale || 1, h, o); g.on = 1; g.W.copy(o.W).applyMatrix4(M); g.Z.copy(o.Z).transformDirection(M); g.Y.copy(o.Y).transformDirection(M); const S = b.k.sh[1], dx = g.W.x - S.x, dz = g.W.z - S.z, d = Math.hypot(dx, dz) || 1; g.pole.set(-dz / d * 0.3, -1, dx / d * 0.3); g.shape = o.shape; return g; }
// and his trunk goes with it as far as his arm is short: forward, the right shoulder first
export function leanTo(b, p) { const S = b.k.sh[1], T = b.arms[1].gW; if (T && b.arms[1].w > 0.5) { const d = T.distanceTo(S) - (b.B.upper + b.B.fore) * 0.97; b.toLock = clamp((b.toLock || 0) + clamp(d, -0.06, 0.06) * 0.5, 0, 0.55); } p.lean += b.toLock || 0; p.twist += 0.8 * (b.toLock || 0); }
export const hand0 = () => ({ W: new V3(), Z: new V3(), Y: new V3(), shape: '' });
// the hole in the wall: its middle (the first room's metres), half its size, how deep
export const BOX = { x: 9.4, y: 1.42, z: 3.05, w: 0.215, h: 0.315, deep: 0.112 };
