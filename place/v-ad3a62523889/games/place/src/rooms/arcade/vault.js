// What ONE PAGE does about the code behind the picture (kod.js: what happens, pure): what stands in the way now, who is thrown out of Mammoth, when it opens from inside, waits, shuts; the shaking under his own eyes.
import { pose, T, PIT, WALL, DEEP, inWay, inside, lengthOf, gone, start } from './kod.js';
import { MID } from './places.js';
import { out, roomAt } from '../../plan.js';
export class Vault {
  // state(): kod.js' state; act(m): say it to everybody; me(), people(): ids; on: { show(kind), shut() }
  constructor({ H, state, act, me, people, on }) {
    Object.assign(this, { H, state, act, me, people, on }); this.r = H.rooms.get('arcade'); this.d = this.r && this.r.doors.tajna; this.there = !!(this.d && this.d.to); this.open = 0; this.ms = []; this.rooms = []; this.n = null; this.empty = 0; this.said = 0; this.P = pose(start(), 0); this.T = 0; if (!this.there) return;
    this.d.D = this; const r = this.r, a = out(r, MID + PIT[0], PIT[1]), b = out(r, MID + PIT[2], PIT[3]); this.own = r.solids.filter((s) => s.id === 'mammoth'); this.pit = Object.assign([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), r.y + 1, r.y], { off: true }); r.blocks = [this.pit];
    this.far = new Set(); const go = (id) => { if (id === r.id || this.far.has(id)) return; this.far.add(id); for (const q of Object.values(H.rooms.get(id).doors)) if (q.to) go(q.to); }; go(this.d.to);   // (whatever lies behind it: the passage, and later the big room)
  }
  get busy() { return this.there && gone(this.state(), this.now || 0); }
  step(dt, now, mine, others) {
    if (!this.there) return; const V = this.state(), r = this.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw), own = (p) => { const dx = p.x - r.x, dz = p.z - r.z; return [dx * c - dz * s - MID, dx * s + dz * c]; }; this.now = now; this.T += dt;
    const P = this.P = pose(V, now); this.open = P.wall; if (this.n !== V.n) { const first = this.n == null; this.n = V.n; if (!first && now - V.t < 3) { if (V.on) this.on.show(V.kind); else this.on.shut(); } }
    const down = P.m >= 1 && P.plate >= 1; for (const q of this.own) q.off = P.m > 0.97; this.pit.off = !(P.hole || (P.m > 0.02 && !down));
    let way = false; const m = mine && own(mine); for (const p of [...(mine ? [mine] : []), ...others]) { const q = own(p); if (inWay(...q)) way = true; else if (this.far.size) { const h = roomAt(this.H, p.x, p.z); if (h && this.far.has(h.id)) way = true; } } this.empty = way ? 0 : this.empty + dt; this.said -= dt;
    const say = (k) => { if (this.said > 0) return; this.said = 0.6; this.act({ k, n: V.n }); };
    if (!V.on) { if (m && inside(...m)) say('in'); else if (P.wall > 0.04 && (mine && inWay(...m) || others.some((p) => inWay(...own(p))))) say('hold'); }
    else if (V.wait && now - V.t >= lengthOf(V)) { const me = this.me(), i = [...this.people()].sort().indexOf(me); if (this.empty > (V.by && V.by === me ? 0.05 : 0.9 + 0.8 * Math.max(0, i))) say('shut'); }   // (who typed it says it, at once; should his page sleep, the others one after another. Somebody still in there: it waits for him)
    if (this.view) this.view(dt, P);
  }
  // under his own eyes: small, quick, dying away; far from the machine and in a seat less. e: { x, y, z, yaw, pitch, roll }
  shake(e, seated) { const q = this.P.quake + 1.5 * this.P.blow; if (!q) return; const r = this.r, d = Math.hypot(e.x - r.x, e.z - r.z), k = q * (seated ? 0.3 : 1) / (1 + (d / 9) ** 2), t = this.T; e.x += 0.008 * k * Math.sin(t * 57.1); e.y += 0.014 * k * Math.sin(t * 71.3 + 1) * (0.6 + 0.4 * Math.sin(t * 13)); e.z += 0.008 * k * Math.sin(t * 63.7 + 2); e.pitch += 0.0064 * k * Math.sin(t * 67.9 + 3); e.yaw += 0.0042 * k * Math.sin(t * 49.3 + 4); e.roll = (e.roll || 0) + 0.0065 * k * Math.sin(t * 43.1); }
}
export { T, WALL, DEEP };
