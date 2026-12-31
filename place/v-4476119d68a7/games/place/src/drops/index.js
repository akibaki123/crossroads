// THE FLOOR, for one page, in the house (main.js) and in the casino town (bay/main.js) alike: throwing (G), looking at a thing that lies there, getting down on hands and knees for it, crawling, one click one thing, getting up; and how all of
// it is drawn. What is where and whose: rule.js. The body: people/fours.js. Money: purse.js (the house), core/keeper.js (the town).
//   o: { scene, S() the floor's state, now(), mine() his id, body(id) -> gait.js Body | null, bodies() all of them, can() he is on his feet and free,
//        pay(c) -> the thing with its name and out of his pocket, or null (`poor` is said) , send(m) { k: 'drop' | 'take', ... } to whoever keeps the floor,
//        world: { free(p, r): p pushed out of what is in the way, at(x, z, y) -> the floor's height or null, sees(x0, z0, x1, z1), shown(x, z), sunk() m }, ears: { coin(x, z, loud), pat(x, z, hard), whiff }, say(word), before(): he is about to go down }
import * as THREE from 'three';
import { KINDS, DROP } from './rule.js';
import { drawn, flight, LOOKS, flat } from './look.js';
import { FOURS, reach, coinIn, fitFours } from '../people/fours.js';
const V = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), r2 = (v) => Math.round(v * 100) / 100;
export const HIM = {
  THROW: [0.9, 2.3], OFF: 0.32, SIDE: 0.3,        // m: how near and far he throws, by where he looks; how much further or nearer, and to the side (rad), of itself
  SEE: 1.75, DOWN: 1.35,                          // m: a coin so near can be gone down for; crawling he looks at one so near
  EDGE: 0.16,                                     // m from a wall at least
  STAY: 2.2, WAIT: 1.7,                           // m, s: nothing lies so near for so long, and he gets up by himself
};
// WHERE IT COMES TO LIE: from his feet outwards along the floor as far as nothing is in the way, and only where somebody on hands and knees gets to it. he: { x, y, z, yaw, pitch }, rnd: chance. -> [x, y, z]
export function landing(W, he, rnd = Math.random, r = KINDS.coin.r) {
  const want = clamp(he.pitch < -0.12 ? 1.5 / Math.tan(-he.pitch) : 2, HIM.THROW[0], HIM.THROW[1]) + (rnd() * 2 - 1) * HIM.OFF, a0 = he.yaw + (rnd() * 2 - 1) * HIM.SIDE, q = { x: 0, z: 0 }, clear = (x, z, rad) => { q.x = x; q.z = z; W.free(q, rad); return Math.hypot(q.x - x, q.z - z) < 0.004; };
  const got = (x, z, y) => { for (let i = 0; i < 12; i++) { const a = i * PI / 6, s = Math.sin(a), c = Math.cos(a); for (const d of [0.42, 0.55]) { const X = x - s * d, Z = z - c * d, f = W.at(X, Z, y); if (f != null && Math.abs(f - y) < 0.2 && clear(X, Z, 0.25) && clear(x - s * (d - 0.4), z - c * (d - 0.4), 0.13) && clear(X - s * 0.2, Z - c * 0.2, 0.17) && clear(X - s * 0.48, Z - c * 0.48, 0.09)) return true; } } return false; };
  let best = null; for (const t of [0, 0.35, -0.35, 0.8, -0.8, 1.4, -1.4, 2.1, -2.1, PI]) { const s = Math.sin(a0 + t), c = Math.cos(a0 + t); let y = he.y, ok = null; const L = []; for (let d = 0.1; d <= want; d += 0.07) { const x = he.x + s * d, z = he.z + c * d, f = W.at(x, z, y); if (f == null || Math.abs(f - y) > 0.3 || !clear(x, z, 0.07)) break; y = f; if (d > 0.3) L.push([x, y, z, d]); } while (L.length && !ok) { const [x, h, z, d] = L.pop(); if (best && d <= best[3] + 0.25) break; if (clear(x, z, HIM.EDGE - r) && got(x, z, h)) ok = [r2(x), r2(h), r2(z), d]; } if (ok && (!best || ok[3] > best[3] + 0.25)) best = ok; if (best && best[3] > want - 0.35) break; }
  return best ? best.slice(0, 3) : [r2(he.x), r2(he.y), r2(he.z)];
}
const _p = new V(), _v = new V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V(1, 1, 1), _m = new THREE.Matrix4(), UP = new V(0, 1, 0), O = Object.assign(new V(), { q: new THREE.Quaternion(), rest: false, down: false });
export class Floor {
  constructor(o) { Object.assign(this, o); this.D = {}; for (const k in LOOKS) { this.D[k] = drawn(k, DROP.ALL + 24); this.scene.add(this.D[k]); } this.T = 0; this.on = false; this.idle = 0; this.target = null; this.hands = []; this.asked = new Map(); this.rang = new Set(); this.threw = -9; this.turn = null; this.next = []; this.ew = 0; this.vis = true; }
  get me() { return this.body(this.mine()); }
  // on hands and knees, or on the way there or back
  get busy() { return this.on || !!(this.me && this.me.fw > 0); }
  // --- G: what is in his hand flies to the floor before him. (Later: whatever he holds; the coin is taken out of his pocket)
  drop(kind, he) {
    if (this.on || this.busy || !this.can()) return false; if (this.T - this.threw < KINDS[kind].wait) { if (this.next.length < 4) this.next.push(kind); return true; }   /* (pressed quicker than a hand throws: they go one after another) */ const b = landing(this.world, he, Math.random, KINDS[kind].r), s = Math.sin(he.yaw), c = Math.cos(he.yaw), q = this.pay({ k: kind, v: KINDS[kind].v, a: [he.x + s * 0.42 - c * 0.16, he.y + 1.12, he.z + c * 0.42 + s * 0.16].map(r2), b }); this.threw = this.T; if (!q) return false; const B = this.me; if (B) B.sign('toss'); this.send({ k: 'drop', c: q }); return true;
  }
  // --- what the floor's keeper has said: somebody (id) dropped c; somebody picked c up (id null: one of the house's guests)
  dropped(c, id) { const b = id !== this.mine() && this.body(id); if (b) b.sign('toss'); }
  taken(c, id) { const mine = id === this.mine(), b = id && this.body(id); this.asked.delete(c.i); if (!b || this.now() - c.t < 0) return; if (!(mine && b.grab && b.grab.i === c.i)) this.grab(b, c, mine ? 0 : 0.12); this.hands.push({ c, b, g: b.grab }); }
  grab(b, c, t = 0) { const R = reach(b.B, b.x, b.z, b.yaw, c.b[0], c.b[2]), s = Math.sin(b.yaw), k = Math.cos(b.yaw), arm = R ? R.arm : (c.b[0] - b.x) * k - (c.b[2] - b.z) * s > 0 ? 0 : 1; b.grab = { t, arm, at: [c.b[0], c.b[1] - this.sunk, c.b[2]], i: c.i }; }
  get sunk() { return this.world.sunk ? this.world.sunk() : 0; }
  // --- what he looks at. eye: { x y z yaw pitch }. (On his knees and looking down: what lies about there, also a little behind his chin, where no neck lets him look)
  look(eye) {
    const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = Math.cos(eye.yaw) * cp, far = this.on ? HIM.DOWN : HIM.SEE, t = this.now(); let b = null, bk = 1; for (const c of this.S().L) { if (t - c.t < 0.75 || this.asked.has(c.i)) continue; const dx = c.b[0] - eye.x, dy = c.b[1] - this.sunk - eye.y, dz = c.b[2] - eye.z, h = Math.hypot(dx, dz), s = dx * fx + dy * fy + dz * fz; if (h > far || Math.abs(dy) > 2.2 || s < 0.05) continue; const off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - s * s)) / (0.055 + 0.05 * s + (this.on ? 0.3 * ease((-eye.pitch - 0.85) / 0.4) : 0)); if (off < bk && this.world.sees(eye.x, eye.z, c.b[0], c.b[2])) { bk = off; b = c; } } return b;
  }
  // a click (or E). true: it was for the floor
  click(e) {
    const c = this.target; if (!this.on) { if (!c || !this.can() || (this.before && this.before(e) === false)) return false; const b = this.me; if (!b) return false; this.on = true; this.idle = 0; this.turn = c; b.four = 1; return true; }
    const b = this.me; if (!b || b.fw < 1) return true; if (!c) { if (e) this.up(); return true; } if (b.grab || !this.at(c)) return true; this.asked.set(c.i, this.T); this.grab(b, c); this.send({ k: 'take', i: c.i }); return true;
  }
  at(c) { const b = this.me; return !!b && !!reach(b.B, b.x, b.z, b.yaw, c.b[0], c.b[2]); }   // (his hand gets to it from where he kneels)
  up() { this.on = false; this.turn = null; }
  near(x, z, y) { return this.S().L.some((c) => Math.abs(c.b[0] - x) < HIM.STAY && Math.abs(c.b[2] - z) < HIM.STAY && Math.hypot(c.b[0] - x, c.b[2] - z) < HIM.STAY && Math.abs(c.b[1] - y) < 0.6 && this.world.sees(x, z, c.b[0], c.b[2])); }
  // --- before his legs move. he: { x y z yaw pitch }, k: { go: he pushes a way, hurry, jump }, mouse: he moves it. -> how fast he may go (m/s), or null: as always
  step(dt, he, k, mouse) {
    this.T += dt; for (const [i, t] of this.asked) if (this.T - t > 4) this.asked.delete(i); if (this.next.length && this.T - this.threw >= KINDS[this.next[0]].wait) this.drop(this.next.shift(), he); const b = this.me; if (!b) return null;
    if (this.on) { if (!this.can(true)) this.up(); else if (b.fw > 0.3 && (k.jump || (k.hurry && k.go))) this.up(); else if (b.fw >= 1 && !b.grab) { if (this.near(he.x, he.z, he.y + this.sunk)) this.idle = 0; else if ((this.idle += dt) > HIM.WAIT) this.up(); } }
    b.four = this.on ? 1 : 0; { const w = ease(b.fw / 0.9); this.ew = w >= this.ew || !(b.lw > 0) ? w : Math.max(w, this.ew - dt * 2.2); } if (!this.on && !(b.fw > 0) && !(this.ew > 0)) return null;   // (ew: how far his eyes are down there; knocked over on his knees they don't jump up first)
    // (on the way down his look goes to what he goes down for)
    if (this.turn && this.on) { if (mouse && b.fw > 0.5) this.turn = null; else { const c = this.turn.b, dx = c[0] - he.x, dz = c[2] - he.z, d = Math.hypot(dx, dz), q = 1 - Math.exp(-dt * 5.5); if (d > 0.15) he.yaw = wrap(he.yaw + wrap(Math.atan2(dx, dz) - he.yaw) * q); he.pitch += (clamp(-Math.atan2(0.62, Math.max(0.16, d - 0.42)), -1.25, -0.2) - he.pitch) * q; if (b.fw >= 1 && b.T) this.turn = null; } }
    return this.on && b.fw >= 1 && !(b.grab && b.grab.t < FOURS.GRAB.POCKET) ? FOURS.V : 0;
  }
  // after them: he is as long as he is
  fit(he) { const b = this.me; if (b && b.fw > 0) fitFours(he, b.yaw, (p, r) => this.world.free(p, r), ease(b.fw)); }
  // his eyes: in his head, low over the floor
  eyes(eye) { const b = this.me; if (!b || !(this.ew > 0)) return; const w = this.ew, s = Math.sin(b.yaw), c = Math.cos(b.yaw); eye.x += (b.eye.x + s * 0.03 - eye.x) * w; eye.z += (b.eye.z + c * 0.03 - eye.z) * w; eye.y += (b.eye.y - eye.y) * w; }
  // the line under his dot
  word(t) { if (!this.on) return this.target ? t('d_down') : ''; const b = this.me; if (!b || b.fw < 1) return ''; return this.target ? (this.at(this.target) ? t('d_take') : t('d_near')) : t('d_up'); }
  // --- everything drawn, after everybody has moved
  frame(dt, eye) {
    this.target = eye && (this.on || this.can()) && !this.wait ? this.look(eye) : null; const t = this.now(), sunk = this.sunk, n = {}, put = (c, p, q) => { const M = this.D[c.k], i = n[c.k] = (n[c.k] || 0); if (i >= M.instanceMatrix.count) return; M.setMatrixAt(i, _m.compose(p, q, _s)); n[c.k]++; };
    if (this.vis) for (const c of this.S().L) { const s = t - c.t; if (s < 0 || !this.world.shown(c.b[0], c.b[2])) continue; flight(c, s, O); put(c, _p.set(O.x, O.y - sunk, O.z), O.q); if (O.down && !this.rang.has(c.i)) { this.rang.add(c.i); if (this.rang.size > 400) this.rang = new Set([...this.rang].slice(-200)); if (s < 1.2) this.ears.coin(O.x, O.z, 0.8, O.y); } }
    for (const b of this.bodies()) { const a = b.arms[1]; if (b.has !== 'coins' || a.shape !== 'novcic' || !(a.w > 0.55) || b.fw > 0) continue; coinIn(b, 1, O, _v); _q2.setFromUnitVectors(UP, _v); put({ k: 'coin' }, O, _q2); }   // (a coin ready in a hand: arm.js)
    for (let i = this.hands.length - 1; i >= 0; i--) { const h = this.hands[i], g = h.g, G = FOURS.GRAB, b = h.b; if (b.grab !== g || g.t > G.POCKET - 0.02) { this.hands.splice(i, 1); continue; } _p.set(h.c.b[0], h.c.b[1] + LOOKS[h.c.k].up - sunk, h.c.b[2]); flat(h.c, _q); const k = ease((g.t - G.REACH) / (G.TAKE - G.REACH)); if (k > 0) { if (!h.rang) { h.rang = 1; this.ears.coin(_p.x, _p.z, 0.35, _p.y); } coinIn(b, g.arm, O, _v); _q2.setFromUnitVectors(UP, _v); _p.lerp(O, k); _q.slerp(_q2, k); } put(h.c, _p, _q); }
    for (const k in this.D) { const M = this.D[k]; M.count = n[k] || 0; M.visible = M.count > 0; if (M.count) M.instanceMatrix.needsUpdate = true; }
    for (const b of this.bodies()) if (b.fw > 0) for (const c of b.cw.c) if (c.pat) { this.ears.pat(c.x, c.z, c.pat, c.y); c.pat = 0; }
  }
}
