// THE FLOOR, for one page, in the house (main.js) and in the casino town (bay/main.js) alike: G tapped drops a coin at his feet, G held raises the arm with it, the mouse aims and letting go throws (his 2 Jan 02:04: "we just do the G and be done with"; throw.js), looking at a thing that lies there, getting down on hands and knees for it, crawling, one click one thing, getting up; and how all of
// it is drawn. What is where and whose: rule.js. The body: people/fours.js. Money: purse.js (the house), core/keeper.js (the town).
//   o: { scene, S() the floor's state, now(), mine() his id, body(id) -> gait.js Body | null, bodies() all of them, can() he is on his feet and free,
//        able() he may hold his arm up (also in a hop), rich(): he has one to throw (or `poor` is said), people(): who can be hit, where they are now (throw.js `struck`), folk(): everybody who turns his head by himself [[body, his name]], hurt(m, c, mine): somebody was hit: his body, his face, his sound
//        pay(c) -> the thing with its name and out of his pocket, or null (`poor` is said) , send(m) { k: 'drop' | 'take', ... } to whoever keeps the floor,
//        world: { free(p, r): p pushed out of what is in the way, at(x, z, y) -> the floor's height or null, sees(x0, z0, x1, z1), shown(x, z), sunk() m } and what throw.js asks of it, ears: { coin(x, z, loud, y), tick(x, z, loud, y, what), sea(x, z, y), whiff(x, z, y), pat(x, z, hard) }, say(word), before(): he is about to go down }
import * as THREE from 'three';
import { KINDS, DROP, clean, lies, known } from './rule.js';
import { ARM, MEETS, ROLL, thrown, struck, speed, off, way, upTo, along, lasts } from './throw.js';
import { Sparks, edge } from './fx.js';
import { drawn, flight, LOOKS, flat } from './look.js';
import { attend } from '../people/jab.js';
import { FOURS, reach, coinIn, fitFours } from '../people/fours.js';
const V = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, hypot = Math.hypot, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), r2 = (v) => Math.round(v * 100) / 100;
export const HIM = {
  THROW: [0.5, 0.95], SIDE: 0.5,                  // m: how near and far a dropped one rolls from his feet, and how far to the side (rad)
  SEE: 1.75, DOWN: 1.35,                          // m: a coin so near can be gone down for; crawling he looks at one so near
  EDGE: 0.16,                                     // m from a wall at least
  STAY: 2.2, WAIT: 1.7,                           // m, s: nothing lies so near for so long, and he gets up by himself
};
const clears = (W, x, z, rad) => { _c.x = x; _c.z = z; W.free(_c, rad); return Math.hypot(_c.x - x, _c.z - z) < 0.004; }, _c = { x: 0, z: 0 };
// does somebody on hands and knees get to what lies there
export function got(W, x, z, y) { for (let i = 0; i < 12; i++) { const a = i * PI / 6, s = Math.sin(a), c = Math.cos(a); for (const d of [0.42, 0.55]) { const X = x - s * d, Z = z - c * d, f = W.at(X, Z, y); if (f != null && Math.abs(f - y) < 0.2 && clears(W, X, Z, 0.25) && clears(W, x - s * (d - 0.4), z - c * (d - 0.4), 0.13) && clears(W, X - s * 0.2, Z - c * 0.2, 0.17) && clears(W, X - s * 0.48, Z - c * 0.48, 0.09)) return true; } } return false; }
// WHERE A DROPPED ONE COMES TO LIE: at his own feet, a little before him, as far as nothing is in the way, and only where somebody on hands and knees gets to it. he: { x, y, z, yaw, pitch }, rnd: chance. -> [x, y, z]
export function landing(W, he, rnd = Math.random, r = KINDS.coin.r) {
  const want = HIM.THROW[0] + rnd() * (HIM.THROW[1] - HIM.THROW[0]), a0 = he.yaw + (rnd() * 2 - 1) * HIM.SIDE;
  let best = null; for (const t of [0, 0.35, -0.35, 0.8, -0.8, 1.4, -1.4, 2.1, -2.1, PI]) { const s = Math.sin(a0 + t), c = Math.cos(a0 + t); let y = he.y, ok = null; const L = []; for (let d = 0.1; d <= want; d += 0.07) { const x = he.x + s * d, z = he.z + c * d, f = W.at(x, z, y); if (f == null || Math.abs(f - y) > 0.3 || !clears(W, x, z, 0.07)) break; y = f; if (d > 0.3) L.push([x, y, z, d]); } while (L.length && !ok) { const [x, h, z, d] = L.pop(); if (best && d <= best[3] + 0.25) break; if (clears(W, x, z, HIM.EDGE - r) && got(W, x, z, h)) ok = [r2(x), r2(h), r2(z), d]; } if (ok && (!best || ok[3] > best[3] + 0.25)) best = ok; if (best && best[3] > want - 0.35) break; }
  return best ? best.slice(0, 3) : [r2(he.x), r2(he.y), r2(he.z)];
}
// somebody as a coin meets him: his head and his trunk, wherever his body has them now (throw.js `struck`)
export const personOf = (b, who) => { const p = b.k.pelvis.elements, c = b.k.chest.elements, h = b.k.hc; return { who, h: [h.x, h.y, h.z], hr: b.B.headR * 1.08, a: [p[12], p[13], p[14]], b: [c[12] + c[4] * 0.16, c[13] + c[5] * 0.16, c[14] + c[6] * 0.16], r: 0.15 + (b.B.belly || 0) * 0.35, yaw: b.yaw + (b.look || 0) }; };
const _p = new V(), _v = new V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V(1, 1, 1), _m = new THREE.Matrix4(), UP = new V(0, 1, 0), O = Object.assign(new V(), { q: new THREE.Quaternion(), rest: false, down: false });
// held by its edge with its flat side along n: the 5 on it stands upright
const _zx = new V(), _zz = new V(), _zy = new V(), _zm = new THREE.Matrix4(); function upright(n, q) { _zy.copy(n).normalize(); _zz.copy(UP).addScaledVector(_zy, -_zy.y); if (_zz.lengthSq() < 1e-4) return q.setFromUnitVectors(UP, _zy); _zz.normalize().negate(); _zx.crossVectors(_zy, _zz); return q.setFromRotationMatrix(_zm.makeBasis(_zx, _zy, _zz)); }
export class Floor {
  constructor(o) { Object.assign(this, o); this.D = {}; for (const k in LOOKS) { this.D[k] = drawn(k, DROP.ALL + 24); this.scene.add(this.D[k]); } this.T = 0; this.on = false; this.idle = 0; this.target = null; this.hands = []; this.asked = new Map(); this.rang = new Set(); this.threw = -9; this.turn = null; this.next = []; this.ew = 0; this.vis = true; this.arm = null; this.hurl = -9; this.air = new Map(); this.seenAt = []; this.sparks = new Sparks(this.scene); this.kick = { t: 9, yaw: 0, pitch: 0, roll: 0 }; }
  get me() { return this.body(this.mine()); }
  // on hands and knees, or on the way there or back
  get busy() { return this.on || !!(this.me && this.me.fw > 0); }
  // --- G down: for a moment nobody knows which it will be; held, the arm goes up. G up: a drop or a throw. cancel(): he lets it be (the right button, a chair, a fall), and keeps the coin
  press(kind = 'coin') { if (this.arm || this.on || this.busy || !this.can()) return false; this.arm = { t: 0, kind, up: false }; return true; }
  get aiming() { return !!this.arm && this.arm.up; }
  release(he, eye) { const A = this.arm; if (!A) return false; this.arm = null; if (!A.up) return this.drop(A.kind, he); if (this.T - this.hurl < ARM.NEXT || this.busy || !this.able()) return false; return this.cast(A.kind, he, eye); }
  rest() { this.arm = null; const b = this.me; if (b && b.cock) b.cock = 0; }   // (he sits down, somewhere his arm is not looked after: nothing stays up)
  cancel() { const was = this.aiming; this.arm = null; return was; }
  hand(he, eye) { const s = Math.sin(he.yaw), c = Math.cos(he.yaw), cp = Math.cos(eye.pitch), sp = Math.sin(eye.pitch); return [eye.x + s * 0.34 * cp - c * 0.2, eye.y + 0.34 * sp - 0.02, eye.z + c * 0.34 * cp + s * 0.2]; }
  // the throw: the whole way worked out here and now, and told
  cast(kind, he, eye) {
    const W = this.world, y = W.at(he.x, he.z, he.y) ?? he.y, home = landing(W, { ...he, y }, Math.random, KINDS[kind].r), w = thrown(W, eye, this.hand(he, eye), home, this.people(), Math.random), q = this.pay({ k: kind, v: KINDS[kind].v, a: w.a, b: w.b, f: w.f }); if (!q) return false;
    this.hurl = this.threw = this.T; const c = clean({ ...q, toss: 1 }), from = this.fingers(this.me, c); if (this.me) this.me.sign('hurl'); this.air.set(q.i, { c, t0: this.now(), from, mine: true, n: 0, k: -1, last: null, hit: new Map() }); this.ears.whiff(eye.x, eye.z, eye.y); this.send({ k: 'drop', c: q }); return true;
  }
  // how far the fingers he holds it in are from where its way begins: for a moment it is drawn from there
  fingers(b, c) { if (!b || !(b.cock > 0.3) || !(b.arms[1].w > 0.5)) return null; coinIn(b, 1, O, _v); const d = [O.x - c.a[0], O.y + this.sunk - c.a[1], O.z - c.a[2]]; return hypot(...d) < 0.9 ? d : null; }
  // --- G tapped: one falls out of his hand at his feet
  drop(kind, he) {
    if (this.on || this.busy || !this.can()) return false; if (this.T - this.threw < KINDS[kind].wait) { if (this.next.length < 4) this.next.push(kind); return true; }   /* (pressed quicker than a hand throws: they go one after another) */ const b = landing(this.world, he, Math.random, KINDS[kind].r), s = Math.sin(he.yaw), c = Math.cos(he.yaw), q = this.pay({ k: kind, v: KINDS[kind].v, a: [he.x + s * 0.3 - c * 0.18, he.y + 0.95, he.z + c * 0.3 + s * 0.18].map(r2), b }); this.threw = this.T; if (!q) return false; const B = this.me; if (B) B.sign('toss'); this.send({ k: 'drop', c: q }); return true;
  }
  // --- what the floor's keeper has said: somebody (id) dropped c, or threw it; it has hit somebody and goes another way; somebody picked c up (id null: one of the house's guests)
  // (a way is played from when it is heard of, here: then a hit, which comes just as late, finds the coin where it was hit)
  dropped(c, id) { const b = id !== this.mine() && this.body(id), from = c.f && b ? this.fingers(b, c) : null; if (b) b.sign(c.f ? 'hurl' : 'toss'); if (c.f && !this.air.has(c.i) && this.now() - c.t < 3) { this.air.set(c.i, { c, t0: this.now(), from, mine: false, k: -1 }); if (b) this.ears.whiff(c.a[0], c.a[2], c.a[1]); } }
  turned(c, m, id) { const A = this.air.get(c.i); if (A && A.mine) return; if (A) { A.c = c; A.k = -1; A.quiet = this.now() - A.t0; } this.struck(c, m, false); }
  // somebody is hit: everybody sees it in the same moment as his own page tells it
  struck(c, m, mine) { const f = c.f; let i = f.length - 5; for (let k = 0; k < f.length; k += 5) if (f[k + 4] >= MEETS.FACE && f[k + 4] <= MEETS.BODY) i = k; const at = { x: f[i + 1], y: f[i + 2], z: f[i + 3] }; this.sparks.burst(at.x, at.y - this.sunk, at.z, m.part === MEETS.BODY ? 5 : 11, m.part === MEETS.BODY ? 0.6 : 1); this.note(at.x, at.z, 2, 2.2, m.who); this.hurt(m, c, mine, at); }
  // he himself is hit: his picture jumps a little and a glint comes from the side it came from. Nothing he does is touched
  ouch(m, yaw, from, calm) { const a = from ? wrap(Math.atan2(from.x, from.z) - yaw) : 0, s = Math.sin(a), face = m.part !== MEETS.BODY; if (!calm) { const soon = this.kick.t < 0.5; this.kick = { t: 0, k: (face ? 1 : 0.45) * (soon ? 0.4 : 1), side: s >= 0 ? 1 : -1, back: Math.cos(a) < 0 ? -1 : 1, face }; } edge(s, Math.cos(a), face); }
  // the picture for it, after his eyes are where they are
  jolt(dt, eye) { const K = this.kick; K.t += dt; if (K.t > 0.7) return; const h = K.k * (K.t < 0.04 ? K.t / 0.04 : Math.exp(-(K.t - 0.04) * 8)) * Math.cos(Math.max(0, K.t - 0.04) * 9); eye.pitch += 0.075 * h * (K.face ? K.back : -0.5); eye.roll = (eye.roll || 0) + 0.045 * h * K.side; eye.yaw -= 0.03 * h * K.side; }
  // --- where the heads go: to who stands there with his arm up, to where one rings, to who has just been hit
  note(x, z, k, s, not = null) { this.seenAt.push({ x, z, k, to: this.T + s, not }); if (this.seenAt.length > 12) this.seenAt.shift(); }
  heads(dt) {
    const up = []; for (const b of this.bodies()) if (b.cock > 0.5 && !(b.fw > 0)) up.push(b); this.seenAt = this.seenAt.filter((q) => q.to > this.T); if (!up.length && !this.seenAt.length && !(this.calm < 1.5)) return; this.calm = up.length || this.seenAt.length ? 0 : (this.calm || 0) + dt;
    for (const [b, who] of this.folk()) { let to = null, k = 1, bd = 7; for (const q of this.seenAt) { if (q.not === who) continue; const d = hypot(q.x - b.x, q.z - b.z); if (d < bd - 0.5 * q.k && d > 0.4) { bd = d; to = q; } } for (const u of up) { const d = hypot(u.x - b.x, u.z - b.z); if (d > 6.5 || d < 0.3) continue; const a = Math.abs(wrap(Math.atan2(b.x - u.x, b.z - u.z) - u.yaw - (u.look || 0))), his = a < 0.16 + 0.1 / d; if (his || d < bd) { bd = his ? 0 : d; to = u; k = his ? 2 : 1; } } if (to && !this.world.sees(b.x, b.z, to.x, to.z)) to = null; attend(b, to, k, dt); }
  }
  taken(c, id) { const mine = id === this.mine(), b = id && this.body(id); this.asked.delete(c.i); if (!b || this.now() - c.t < 0) return; if (!(mine && b.grab && b.grab.i === c.i)) this.grab(b, c, mine ? 0 : 0.12); this.hands.push({ c, b, g: b.grab }); }
  grab(b, c, t = 0) { const R = reach(b.B, b.x, b.z, b.yaw, c.b[0], c.b[2]), s = Math.sin(b.yaw), k = Math.cos(b.yaw), arm = R ? R.arm : (c.b[0] - b.x) * k - (c.b[2] - b.z) * s > 0 ? 0 : 1; b.grab = { t, arm, at: [c.b[0], c.b[1] - this.sunk, c.b[2]], i: c.i }; }
  get sunk() { return this.world.sunk ? this.world.sunk() : 0; }
  // --- what he looks at. eye: { x y z yaw pitch }. (On his knees and looking down: what lies about there, also a little behind his chin, where no neck lets him look)
  look(eye) {
    const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = Math.cos(eye.yaw) * cp, far = this.on ? HIM.DOWN : HIM.SEE, t = this.now(); let b = null, bk = 1; for (const c of this.S().L) { if (t - c.t < lies(c) || this.flies(c) || this.asked.has(c.i)) continue; const dx = c.b[0] - eye.x, dy = c.b[1] - this.sunk - eye.y, dz = c.b[2] - eye.z, h = Math.hypot(dx, dz), s = dx * fx + dy * fy + dz * fz; if (h > far || Math.abs(dy) > 2.2 || s < 0.05) continue; const off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - s * s)) / (0.055 + 0.05 * s + (this.on ? 0.3 * ease((-eye.pitch - 0.85) / 0.4) : 0)); if (off < bk && this.world.sees(eye.x, eye.z, c.b[0], c.b[2])) { bk = off; b = c; } } return b;
  }
  flies(c) { const A = this.air.get(c.i); return !!A && this.now() - A.t0 < lasts(A.c.f); }
  // a click (or E). true: it was for the floor
  click(e) {
    if (this.aiming) return true; this.arm = null; const c = this.target;   // (with his arm up a click is for nothing else: no gun goes off, no chair is taken, nobody kneels)
 if (!this.on) { if (!c || !this.can() || (this.before && this.before(e) === false)) return false; const b = this.me; if (!b) return false; this.on = true; this.idle = 0; this.turn = c; b.four = 1; return true; }
    const b = this.me; if (!b || b.fw < 1) return true; if (!c) { if (e) this.up(); return true; } if (b.grab || !this.at(c)) return true; this.asked.set(c.i, this.T); this.grab(b, c); this.send({ k: 'take', i: c.i }); return true;
  }
  at(c) { const b = this.me; return !!b && !!reach(b.B, b.x, b.z, b.yaw, c.b[0], c.b[2]); }   // (his hand gets to it from where he kneels)
  up() { this.on = false; this.turn = null; }
  near(x, z, y) { return this.S().L.some((c) => Math.abs(c.b[0] - x) < HIM.STAY && Math.abs(c.b[2] - z) < HIM.STAY && Math.hypot(c.b[0] - x, c.b[2] - z) < HIM.STAY && Math.abs(c.b[1] - y) < 0.6 && this.world.sees(x, z, c.b[0], c.b[2])); }
  // --- before his legs move. he: { x y z yaw pitch }, k: { go: he pushes a way, hurry, jump }, mouse: he moves it. -> how fast he may go (m/s), or null: as always
  step(dt, he, k, mouse) {
    this.T += dt; for (const [i, t] of this.asked) if (this.T - t > 4) this.asked.delete(i); if (this.next.length && this.T - this.threw >= KINDS[this.next[0]].wait) this.drop(this.next.shift(), he); const b = this.me; if (!b) return null;
    { const A = this.arm; if (A && !this.able()) this.arm = null; else if (A && (A.t += dt) > ARM.HOLD && !A.up) { if (this.rich()) A.up = true; else this.arm = null; } const on = this.aiming; if (on && !(b.cock > 0.3)) b.cock = 0.3; b.cock = on ? Math.min(1, (b.cock || 0) + dt / 0.16) : b.sg && b.sg.g === 'hurl' ? 0 : Math.max(0, (b.cock || 0) - dt / 0.22); }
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
  word(t) { if (this.aiming) return t('d_aim'); if (!this.on) return this.target ? t('d_down') : ''; const b = this.me; if (!b || b.fw < 1) return ''; return this.target ? (this.at(this.target) ? t('d_take') : t('d_near')) : t('d_up'); }
  // --- what is in the air: it rings where it meets something; his own ones are looked after: whoever stands in the way now is hit now
  live(t) {
    for (const [i, A] of this.air) {
      const s = t - A.t0, f = A.c.f, T = lasts(f); if (s > T + 1.2 && (!A.mine || known(this.S(), i) || s > T + 12)) { this.air.delete(i); continue; } if (s > T + 0.1) continue; along(f, s, O); const sunk = this.sunk, here = this.world.shown(O.x, O.z);
      if (A.k < 0) A.k = A.quiet != null ? f.reduce((n, v, j) => (j % 5 === 0 && v <= A.quiet ? j / 5 : n), 0) : 0;
      while (A.k < O.i) { const j = ++A.k * 5, c = f[j + 4] % ROLL, x = f[j + 1], y = f[j + 2], z = f[j + 3]; if (A.k < O.i && s - f[j] > 0.25) continue; const v = speed(f, f[j] - 0.005), hard = clamp(Math.hypot(...v) / 9, 0, 1); if (f[j - 1] >= ROLL) { if (c === MEETS.FLOOR && j === f.length - 5) this.ears.tick(x, z, 0.5, y, 'flat'); continue; } if (c === MEETS.SEA) { if (y < 0.3 && this.ears.sea) this.ears.sea(x, z, y); continue; } if (c === MEETS.FLOOR || c === MEETS.TABLE) { if (Math.abs(v[1]) > 1) this.ears.coin(x, z, 0.25 + 0.75 * clamp(Math.abs(v[1]) / 6, 0, 1), y); else this.ears.tick(x, z, 0.4, y, 'table'); } else if (c === MEETS.WALL) this.ears.tick(x, z, 0.3 + 0.7 * hard, y, 'wall'); if (here && hard > 0.25) this.sparks.burst(x, y - sunk + 0.02, z, 2 + Math.round(hard * 4)); this.note(x, z, 1, 1.3); }
      if (!O.roll && !O.hid && here && this.vis && O.v + 1 > 2 && s > 0.12) this.sparks.trail(i, f, s, sunk);
      if (!A.mine || O.hid || A.n >= 3 || s >= T) { A.last = null; continue; } const now = [O.x, O.y, O.z], was = A.last; A.last = now; if (!was || s < 0.03) continue; if (O.roll) continue; const h = struck(was, now, this.people().filter((p) => !(t - (A.hit.get(p.who) ?? -9) < 0.35))); if (!h) continue;
      A.n++; A.hit.set(h.who, t); const v = off(speed(f, s), h.n), U = upTo(f, s), cut = U.length > 20 ? [...U.slice(0, 5), ...U.slice(-15)] : U, n = h.n, at = [h.x + n[0] * 0.02, h.y + n[1] * 0.02, h.z + n[2] * 0.02], me = this.me, home = landing(this.world, { x: me.x, y: this.world.at(me.x, me.z, me.y) ?? me.y, z: me.z, yaw: me.yaw }), w = way(this.world, at, v, home, Math.random, s, cut, h.part); A.c = { ...A.c, f: w.f, b: w.b }; A.k = cut.length / 5; A.last = null;
      const m = { k: 'hit', i, p: A.c.p, who: h.who, part: h.part, f: w.f, b: w.b, x: r2(me.x), z: r2(me.z) }; this.send(m); this.struck(A.c, m, true);
    }
  }
  // --- everything drawn, after everybody has moved
  frame(dt, eye) {
    this.target = eye && (this.on || this.can()) && !this.wait ? this.look(eye) : null; const t = this.now(), sunk = this.sunk, n = {}, put = (c, p, q, k = 1) => { const M = this.D[c.k], i = n[c.k] = (n[c.k] || 0); if (i >= M.instanceMatrix.count) return; M.setMatrixAt(i, _m.compose(p, q, _s.setScalar(k))); n[c.k]++; };
    this.live(t); this.heads(dt); const one = (c, s, from) => { if (s < 0 || !this.world.shown(c.b[0], c.b[2])) return; flight(c, s, O); if (O.hid) return; if (from && s < 0.16) { const k = 1 - ease(s / 0.16); O.x += from[0] * k; O.y += from[1] * k; O.z += from[2] * k; O.k = 1 + (O.k - 1) * (1 - k); } put(c, _p.set(O.x, O.y - sunk, O.z), O.q, O.k); if (O.down && !c.f && !this.rang.has(c.i)) { this.rang.add(c.i); if (this.rang.size > 400) this.rang = new Set([...this.rang].slice(-200)); if (s < 1.2) { this.ears.coin(O.x, O.z, 0.8, O.y); this.note(O.x, O.z, 1, 1.3); } } };
    if (this.vis) { for (const c of this.S().L) { const A = this.air.get(c.i); if (A) continue; one(c, t - c.t); } for (const [i, A] of this.air) { if (known(this.S(), i) && !this.S().L.some((c) => c.i === i)) { this.air.delete(i); continue; } one(A.c, t - A.t0, A.from); } }
    this.sparks.frame(dt, eye || this.seeing);
    for (const b of this.bodies()) { const a = b.arms[1]; if ((b.has !== 'coins' && !(b.cock > 0.1)) || a.shape !== 'novcic' || !(a.w > 0.55) || b.fw > 0 || (b.sg && b.sg.g === 'hurl')) continue; coinIn(b, 1, O, _v); const up = !b.mine && b.cock > 0.1, E = eye || this.seeing; if (up && E) { const d = hypot(E.x - O.x, E.y - O.y, E.z - O.z); if (d > 1.2) _v.set((E.x - O.x) / d, (E.y - O.y) / d, (E.z - O.z) / d); if (b.cock > 0.9 && !b.shone) this.sparks.star(O.x, O.y, O.z, 0.7); } b.shone = up && b.cock > 0.9; upright(_v, _q2); put({ k: 'coin' }, O, _q2, up ? 1 + 0.6 * b.cock : 1); }   // (a coin ready in a hand: arm.js)
    for (let i = this.hands.length - 1; i >= 0; i--) { const h = this.hands[i], g = h.g, G = FOURS.GRAB, b = h.b; if (b.grab !== g || g.t > G.POCKET - 0.02) { this.hands.splice(i, 1); continue; } _p.set(h.c.b[0], h.c.b[1] + LOOKS[h.c.k].up - sunk, h.c.b[2]); flat(h.c, _q); const k = ease((g.t - G.REACH) / (G.TAKE - G.REACH)); if (k > 0) { if (!h.rang) { h.rang = 1; this.ears.coin(_p.x, _p.z, 0.35, _p.y); } coinIn(b, g.arm, O, _v); upright(_v, _q2); _p.lerp(O, k); _q.slerp(_q2, k); } put(h.c, _p, _q); }
    for (const k in this.D) { const M = this.D[k]; M.count = n[k] || 0; M.visible = M.count > 0; if (M.count) M.instanceMatrix.needsUpdate = true; }
    for (const b of this.bodies()) if (b.fw > 0) for (const c of b.cw.c) if (c.pat) { this.ears.pat(c.x, c.z, c.pat, c.y); c.pat = 0; }
  }
}
