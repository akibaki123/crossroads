// THE CLUB'S GUESTS at the bar (bar.js says who, where and what each of them does at any moment of the house's clock): made people (face/), sitting on their stools with their feet on the rail, a beer or a glass of rakija before them.
// A drink stands on the bar, or is in the hand that lifts it, never between the two: the hand closes on it where it stands. Heads go to her, to whoever they talk with, and for a moment to him who sits down beside them.
// Only here on every screen, nothing is sent. Nobody is made before somebody is in the entrance or the club, one at a time; who isn't seen isn't moved.
import * as THREE from 'three';
import { Walker } from '../../people/walker.js';
import { customOf } from '../../../../mau-mau/src/view/custom.js';
import { bodySteps } from '../../../../mau-mau/src/view/bodies.js';
import { use as faces } from '../../face/draw.js';
import { idOf } from '../../face/record.js';
import { bottles, bottleGoal, bottleAt, bottleLook, fill, pour, slosh } from '../../people/bottle.js';
import { GRIPS } from '../../../../mau-mau/src/view/grips.js';
import { KINDS } from '../../../../mau-mau/src/things/kinds.js';
import { GUESTS, STOOL, DRINK, stools, act } from './bar.js';
const V = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, s1 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// FAR / NEAR: further than this (m) the light body, nearer than that the whole one: whoever sits at the bar sees all of them whole, right across the stage; whoever is further off than CALM is moved only so often (s)
export const SEEN = { FAR: 7.4, NEAR: 7.0, CALM: 4.4, RATE: 1 / 30 };
const _p = new V(), _q = new THREE.Quaternion(), _t = new V();
export class Guests {
  // o: { kit, world(x, z), head(): where her head is, F(): the parts of her show }
  constructor(o) { this.o = o; this.L = GUESTS.map((g, i) => { const s = stools.find((q) => q.k === g.on), [x, z] = o.world(s.x, s.z), yaw = s.yaw + o.kit.room.yaw; return { g, i, x, z, y: o.kit.room.y, yaw, id: null, w: null, state: 0, yw: 0, pt: 0.2, acc: 1, first: true }; }); this.asked = false; }
  // everybody's body made ahead, a step at a time between the pictures
  want() { if (this.asked) return; this.asked = true; faces(); bottles(); const D = this.o.kit.door(), mk = (e) => () => (function* () { e.id = idOf(e.g.rec); const P = customOf(e.id); yield 20; if (P) yield* bodySteps(P.spec, true); e.state = 1; })(); if (D.idle) D.idle(...this.L.map(mk)); else for (const e of this.L) { const g = mk(e)(); while (!g.next().done); } }
  make(e) {
    const g = e.g, w = e.w = new Walker(e.id, '', this.o.kit.group, { low: true, seed: 11 + e.i * 5 }), b = w.b, k = b.B.handScale || 1, kind = g.has === 'glass' ? 'glass' : 'bottle', G = GRIPS[kind], c = Math.cos(e.yaw), s = Math.sin(e.yaw), at = (x, y, z) => new V(e.x + c * x + s * z, e.y + y, e.z - s * x + c * z); w.tag.visible = false; b.sit = 1; e.state = 2; e.look = bottleLook(kind === 'glass' ? 'glass' : 'beer', g.has === 'beerB' ? 1 : 0); if (e.look) { w.root.add(e.look); e.look.traverse((q) => { q.frustumCulled = false; }); }
    // where it stands, and the hand on it there (a glass stays in the hand, held over the bar: the hand closes round its foot)
    const sc = G.s * k, gy = KINDS[kind].points.grip[1] * sc; e.scale = sc; e.stand = at(DRINK.x, STOOL.counter, DRINK.z); const up = kind === 'glass' ? DRINK.over : 0; e.rest = { p: at(kind === 'glass' ? DRINK.x - 0.03 : DRINK.x, STOOL.counter + gy + up, DRINK.z), a: new V(0, 1, 0), h: at(-0.55, 0, 0.8).sub(at(0, 0, 0)).normalize() }; e.p0 = e.rest.p.clone(); e.raise = at(DRINK.x + 0.02, STOOL.counter + 0.52, DRINK.z + 0.06);
    e.h = { kind: kind === 'glass' ? 'glass' : 'beer', u: 0, full: 1, low: 0, k: 1, rest: e.rest }; const reach = 0.12 + (b.B.belly > 0.13 ? 0 : 0.02);
    e.does = { kind: 'seat', x: e.x, y: e.y, z: e.z, yaw: e.yaw, h: STOOL.top, table: STOOL.counter + 0.01 + Math.max(0, k - 1) * 0.05, reach, wide: 0.03, rest: STOOL.foot, cards: 0,
      arm: (B, a, i, g2) => { if (i || (B.sg && B.sg.g === 'clap')) return undefined; return bottleGoal(B, e.h, g2); },
      pose: (B, p) => { p.lean += 0.1 - 0.12 * e.u + 0.06 * Math.sin(B.T * 0.5 + e.i) - 0.1 * e.cheer; p.side += 0.03 * Math.sin(B.T * 0.37 + e.i * 2); p.hPitch += 0.16 * e.nod + 0.03 * e.say * Math.sin(B.T * 5.3); p.hYaw += 0.05 * e.say * Math.sin(B.T * 2.9); p.twist += e.yw * 0.12; } }; e.u = e.cheer = e.nod = e.say = 0;
  }
  // now: the house's clock; eye: whose eyes
  frame(dt, now, eye) {
    const kit = this.o.kit, F = this.o.F(), D = kit.door(); let made = false; const beside = {}; for (const p of D.people.values()) { const m = p.use && /^klub\/stolica(\d+)$/.exec(p.use); if (m) beside[m[1]] = p.id; }
    for (const e of this.L) {
      if (e.state === 1 && !made) { this.make(e); made = true; } if (!e.w) continue;
      const w = e.w, v = kit.sees(e.x, e.z, 1.1); w.show(v); e.acc = Math.min(0.1, e.acc + dt); if (!v) continue; const d = Math.hypot(eye.x - e.x, eye.z - e.z); w.far(d > (w.light ? SEEN.NEAR : SEEN.FAR)); if (d > SEEN.CALM && !e.first && e.acc < SEEN.RATE * 0.98) continue; const st = e.acc; e.acc = 0;
      const a = act(e.i, now, F), b = w.b; let to = null, turn = 1; const side = [e.g.on - 1, e.g.on + 1].map((k) => (k + STOOL.n) % STOOL.n).find((k) => beside[k]);
      if (side == null) e.met = 0; else e.met = (e.met || 0) + st;   // (somebody sat down beside him: a look and a nod, then back to the show)
      if (e.met > 0.4 && e.met < 3.2 && a.u < 0.05) { const q = D.at(beside[side], 0) || eye, s = stools.find((x) => x.k === side), [x, z] = this.o.world(s.x, s.z); void q; to = _t.set(x, e.y + 1.5, z); a.nod = s1((e.met - 1) / 0.25) * (1 - s1((e.met - 1.5) / 0.3)); a.smile = true; a.say = 0; }
      else if (a.on === 'mate' && this.L[e.g.with].w) { to = _t.copy(this.L[e.g.with].w.b.k.hc); turn = a.turn; } const h = this.o.head(), aim = (p) => { const x = p.x - e.x, z = p.z - e.z, y = p.y - (b.k.hc.y || e.y + 1.5); return [wrap(Math.atan2(x, z) - e.yaw), Math.atan2(y, Math.hypot(x, z))]; };
      let [yw, pt] = aim(h); if (to) { const [y2, p2] = aim(to); yw += (y2 - yw) * turn; pt += (p2 - pt) * turn; } if (a.on === 'room') { yw += a.turn * 1.0; pt *= 1 - Math.abs(a.turn); } yw = clamp(yw, -1.18, 1.18); pt = clamp(pt, -0.5, 0.5); const q = e.first ? 1 : 1 - Math.exp(-st * 4.5); e.yw += (yw - e.yw) * q; e.pt += (pt - e.pt) * q;
      // the drink: how near his lips, or up to her
      e.u = a.u; e.cheer = a.cheer; e.nod = a.nod; e.say = a.say; e.h.u = a.u; e.h.full = a.full; const up = a.g === 'raise' ? s1(a.gt / 0.5) * (1 - s1((a.gt - 1.7) / 0.5)) : 0; e.up = up; e.rest.p.copy(e.p0).lerp(e.raise, up);
      if (a.g && a.g !== 'raise' && a.gt < 0.5 && e.did !== a.g + Math.floor(now / 6)) { e.did = a.g + Math.floor(now / 6); w.sign(a.g); }
      if (a.say > 0.05) b.mood = { t: 0.3, mouth: 'open', open: a.say * Math.max(0, 0.45 + 0.55 * Math.sin(b.T * 15) * Math.sin(b.T * 6.1 + 1)), lift: 0.25 }; else if (a.cheer > 0.3 && a.u < 0.1) b.mood = { t: 0.3, mouth: e.i % 3 ? 'laugh' : 'grin', lift: 0.8, open: 0.8 }; else if ((a.on === 'mate' && a.turn > 0.5 && a.u < 0.05) || a.smile) b.mood = { t: 0.3, mouth: 'smile', lift: 0.3 };
      w.move(e.first ? 0.1 : st, { x: e.x, y: e.y, z: e.z, yaw: e.yaw + e.yw, pitch: e.pt }, () => e.y, e.does); if (e.first) { for (let i = 0; i < 14; i++) w.move(0.1, { x: e.x, y: e.y, z: e.z, yaw: e.yaw + e.yw, pitch: e.pt }, () => e.y, e.does); e.first = false; }
      this.drink(e, st);
    }
  }
  drink(e, dt) { const g = e.look; if (!g) return; const kind = e.h.kind, k = e.w.b.B.handScale || 1, o = bottleAt(kind, e.w.b.arms[0].out, k), held = kind === 'glass' ? 1 : s1(Math.max(e.h.u, e.up) * 12);
    g.position.copy(e.stand).lerp(_p.copy(o.pos), held); g.quaternion.identity().slerp(_q.copy(o.quat), held); g.scale.setScalar(o.scale); const f = e.h.full * (kind === 'glass' ? 1 : 0.71); if (e.f == null || Math.abs(f - e.f) > 0.004) { e.f = e.f == null ? f : e.f + clamp(f - e.f, -dt * 0.12, dt * 0.35); if (kind === 'glass') pour(g, e.f); else fill(g, e.f); } g.updateMatrixWorld(true); slosh(g, dt); }
}
