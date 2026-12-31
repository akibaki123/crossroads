// THE BOUNCER of the club's poker: the doorman from the street outside (street/people.js), in here a second time; nothing out there changes. A cheat was pointed at (state.poker.drag): he comes in by the door, takes him by the collar, drags him
// off his chair backwards, out of the room, lets go of him in the corridor and goes back to his place. The game goes on meanwhile. It is all worked out of the clock (track), so every page sees the same; the one who is dragged is moved by his own page (main.js haul).
import * as THREE from 'three';
import { doorman, POSES } from '../../street/people.js';
import { track, wrap } from './drag.js';
export class Scene {
  constructor(kit, L) {
    this.kit = kit; this.L = L; const POST = L.post, r = this.r = kit.room, G = new THREE.Group(); kit.gl().scene.add(G); kit.both(G, [r.id, ...(L.sees || [])]); this.m = doorman('door', G, 11); const p = this.world(POST[0], POST[1]); this.m.put(p[0], p[1], POST[2] + r.yaw, null); this.rest = POSES.post(this.m.o); this.hand = null; this.dropped = 0; this.u = 0;
    this.grip = { kind: 'post', pose: (b, p) => { p.lean += 0.12; }, arm: (b, a, i, g) => { if (i !== 1 || !this.hand) return null; g.on = 1; g.W.copy(this.hand); g.Z.set(this.hand.x - b.x, -0.1, this.hand.z - b.z).normalize(); g.Y.set(0, 1, 0); g.pole.set(0, -1, 0); g.shape = 'fist'; g.fast = 1; return g; } };
  }
  world(x, z) { const r = this.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw); return [r.x + x * c + z * s, r.z - x * s + z * c]; }
  now() { const D = this.L.state(this.kit.state()).drag; return D ? track(this.L, D, this.kit.door().now()) : null; }
  frame(dt) {
    const q = this.now(), o = this.m.o, D = this.L.state(this.kit.state()).drag, POST = this.L.post, to = q ? q.m : { x: POST[0], z: POST[1], yaw: POST[2] }, p = this.world(to.x, to.z); o.x = p[0]; o.z = p[1]; o.y = this.r.y; o.yaw += wrap(to.yaw + this.r.yaw - o.yaw) * (1 - Math.exp(-dt * 9)); this.hand = null;
    if (q && q.m.hand > 0) { const w = this.kit.body(D.id); if (w) { const n = w.b.k.neck.elements; this.hand = (this._h || (this._h = w.b.eye.clone())).set(n[12], n[13] - 0.06, n[14]); } } this.m.does = this.hand ? this.grip : q ? null : this.rest; this.u += dt; this.m.move(dt, this.u);
  }
  // main.js asks: is he the one who is dragged just now -> where he is put, or null. (owed: what the keeper has said once is done to him even if his page slept through it or drew no picture meanwhile: then he lies outside at once)
  haul(id) {
    const S = this.L.state(this.kit.state()).drag, DROP = this.L.drop; if (S && S.id === id && S.t0 !== this.dropped && (!this.owed || this.owed.t0 !== S.t0)) this.owed = { ...S }; const D = this.owed; if (!D || D.id !== id) return null; const t = this.kit.door().now(), q = track(this.L, D, t), yaw = this.r.yaw;
    if (q && q.c && q.c.drop === undefined) { const [x, z] = this.world(q.c.x, q.c.z); return { x, z, yaw: q.c.yaw + yaw }; } if (t < D.t0 + 1 || (q && !q.c && !q.back)) return null; this.owed = null; this.dropped = D.t0; const [x, z] = this.world(...DROP); return { x, z, yaw: Math.PI / 2 + yaw, drop: true, dx: 1, dz: 0 };
  }
}
