// What ONE PAGE does about the code behind the picture (kod.js: what happens, pure): what stands in the way now, who is thrown out of Mammoth, when it opens from inside, waits, shuts; the shaking under his own eyes.
import { pose, T, STAY, PIT, WALL, DEEP, inWay, around, inside, lengthOf, gone, start } from './kod.js';
import { out } from '../../plan.js';
export class Vault {
  // state(): kod.js' state; act(m): say it to everybody; me(), people(): ids; on: { show(kind), kick() }
  constructor({ H, state, act, me, people, on }) {
    Object.assign(this, { H, state, act, me, people, on }); this.r = H.rooms.get('arcade'); this.d = this.r && this.r.doors.tajna; this.there = !!(this.d && this.d.to); this.open = 0; this.ms = []; this.rooms = []; this.n = null; this.empty = 0; this.said = 0; this.went = false; this.P = pose(start(), 0); this.T = 0; if (!this.there) return;
    this.d.D = this; const r = this.r, a = out(r, PIT[0], PIT[1]), b = out(r, PIT[2], PIT[3]); this.own = r.solids.filter((s) => s.id === 'mammoth'); this.pit = Object.assign([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), r.y + 1, r.y], { off: true }); r.blocks = [this.pit];
  }
  get busy() { return this.there && gone(this.state(), this.now || 0); }
  step(dt, now, mine, others) {
    if (!this.there) return; const V = this.state(), r = this.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw), own = (p) => { const dx = p.x - r.x, dz = p.z - r.z; return [dx * c - dz * s, dx * s + dz * c]; }; this.now = now; this.T += dt;
    const P = this.P = pose(V, now); this.open = P.wall; if (this.n !== V.n) { const first = this.n == null; this.n = V.n; this.went = false; if (V.on && !first && now - V.t < 3) this.on.show(V.kind); }
    const down = P.m >= 1 && P.plate >= 1; for (const q of this.own) q.off = P.m > 0.97; this.pit.off = !(P.hole || (P.m > 0.02 && !down));
    let way = false, near = false; const m = mine && own(mine); for (const q of [...(m ? [m] : []), ...others.map(own)]) { if (inWay(...q)) way = true; if (around(...q)) near = true; if (q[1] < -2.8) this.went = true; } this.empty = near ? 0 : this.empty + dt; this.said -= dt;
    const say = (k) => { if (this.said > 0) return; this.said = 0.6; this.act({ k, n: V.n }); };
    if (!V.on) { if (m && inside(...m)) say('in'); else if (way && P.wall > 0.04) say('hold'); }
    else { const age = now - V.t - lengthOf(V); if (age > (this.went ? 6 : STAY.least) && this.empty > STAY.empty) { const L = [...this.people()].sort(), i = L.indexOf(this.me()); if (this.empty > STAY.empty + 0.8 * Math.max(0, i)) say('shut'); } }   // (the first on the list says it; should his page sleep, the next)
    if (this.view) this.view(dt, P);
  }
  // under his own eyes: small, quick, dying away; far from the machine and in a seat less. e: { x, y, z, yaw, pitch, roll }
  shake(e, seated) { const q = this.P.quake + 1.5 * this.P.blow; if (!q) return; const r = this.r, d = Math.hypot(e.x - r.x, e.z - r.z), k = q * (seated ? 0.3 : 1) / (1 + (d / 9) ** 2), t = this.T; e.x += 0.008 * k * Math.sin(t * 57.1); e.y += 0.014 * k * Math.sin(t * 71.3 + 1) * (0.6 + 0.4 * Math.sin(t * 13)); e.z += 0.008 * k * Math.sin(t * 63.7 + 2); e.pitch += 0.0064 * k * Math.sin(t * 67.9 + 3); e.yaw += 0.0042 * k * Math.sin(t * 49.3 + 4); e.roll = (e.roll || 0) + 0.0065 * k * Math.sin(t * 43.1); }
}
export { T, WALL, DEEP };
