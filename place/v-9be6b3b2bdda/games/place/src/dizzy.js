// How a drunk (and a high one) sees the house: Mau Mau's own ladder (view/tipsy.js: gold light, bleeding lamps, a rocking room, two of everything, the tunnel; smoke, water, melting)
// with his eyes on a walk instead of a table. The drink's level comes from drunk.js, the hits live in Tipsy's own pool (his screen only); here is only what a table can't
// have: his feet, his fall, waking up on the floor. Loaded when he comes near the fridge or the jar.
import * as THREE from 'three';
import { Tipsy } from '../../mau-mau/src/view/tipsy.js';
import { TipsyFx } from '../../mau-mau/src/view/tipsy-fx.js';
class Fx extends TipsyFx { get on() { return this.ok; } }   // (the house draws its people light, KVALITET NIZAK; this picture it can afford)
const _p = new THREE.Vector3(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export class Dizzy {
  constructor(renderer) { this.t = new Tipsy(null, null); this.t.jokes = { update() {} }; this.t.fx = new Fx(); this.r = renderer; this.lie = 0; this.blk = 0; this.any = false; }
  prime() { this.t.fx.prime(this.r); }
  get lag() { return this.any ? this.t.L.lag : 0; }
  hit() { this.t.hit(); }
  clear() { this.t.weed.reset(); this.t.W.fill(0); this.t.wild.on = false; }   // (a game: he sits down with a clear head)
  // L: drunk.js level() of him now
  // sky: 0 in the house, 1 out there on the ride
  step(dt, L, sky = 0) {
    const T = this.t, now = T.t + dt; T.rec = { c: L.show, at: now, d: [] }; T.hostAt = now; T.hostT = now; if (L.fuse > 0 && !L.down) T.rec.zz = { k: 'fuse', at: now - L.fuse * 5 }; T.update(dt); T.down = 0; T.peek = 0; if (L.down) T.fuse = 1;
    this.lie = clamp(this.lie + (L.down ? dt / 0.55 : -dt / 1.5), 0, 1); const b = L.down && L.since > 0.35 ? 1 : 0; this.blk = clamp(this.blk + (b ? dt / 0.35 : -dt / 1.4), 0, 1); this.any = L.show > 0.02 || T.h > 0.01 || this.lie > 0 || this.blk > 0 || T.riseK >= 0 || T.W.some((w) => w > 0);
    { const P = T.P; P.vig *= 0.7; P.bri *= 1 + 0.12 * Math.min(1, L.show / 4); if (!L.fuse) { P.tun *= 0.8; P.lidT *= 0.75; } }   // (the house is darker than a stadium at night: the same numbers would leave him in the dark)
    if (sky > 0) { const P = T.P, q = 1 - sky; P.bloom *= 0.3 + 0.7 * q; P.glow *= 0.2 + 0.8 * q; P.caus *= 0.45 + 0.55 * q; P.bri *= 0.82 + 0.18 * q; P.con = 1 + (P.con - 1) * (0.4 + 0.6 * q); }   // (on the ride there is a bright sky: the lamps' bleeding would wash all of it out)
    if (this.any && this.blk > 0) { T.P.lidT = Math.max(T.P.lidT, ease(this.blk * 1.4) * 1.2); T.P.lidB = Math.max(T.P.lidB, ease(this.blk * 1.4) * 1.2); }
  }
  // the camera, already where his eyes are: it leans, rocks and slides; at OUT it goes down with him (floor: the height he lies at)
  cam(c, floor) {
    if (!this.any) return; _p.copy(c.position); this.t.cam(c); c.position.copy(_p); const k = ease(this.lie); if (k > 0) { c.position.y += (floor + 0.2 - c.position.y) * k; c.rotateX(0.95 * k); c.rotateZ(0.7 * k); }
  }
  get black() { return ease(this.blk * 1.15 - 0.15); }
  draw(dt) { if (this.any && this.blk < 0.999) this.t.fx.draw(this.r, this.t.P, this.t.t, dt); }
}
