// The friends in the bay: the house's own bodies (people/walker.js), where the line says they are. Nothing of them is changed here.
import { Vector3 } from 'three';
import { customOf } from '../../../../mau-mau/src/view/custom.js';
import { bodySteps } from '../../../../mau-mau/src/view/bodies.js';
import { Walker } from '../../people/walker.js';
const AX = new Vector3(), P = new Vector3();
export class Friends {
  constructor(scene, line, place) { this.scene = scene; this.line = line; this.P = place; this.W = new Map(); this.made = new Map(); this.list = []; }
  // a made person's body (src/face) is made a step at a time between the pictures; then he stands there
  ready(id) { const c = customOf(id); if (!c) return true; let S = this.made.get(id); if (!S) this.made.set(id, S = { it: bodySteps(c.spec, true), done: false }); const t = performance.now(); while (!S.done && performance.now() - t < 5) S.done = !!S.it.next().done; return S.done; }
  down(id) { const e = this.W.get(id); if (e) e.lies = 2; }   // something has thrown him down: he lies as long as his own page says so (go & 32, core/hurt.js) and the crowd's page still has him on the floor (lying(id), main.js): who is patched up while he looks elsewhere doesn't stay down for the others
  sign(id, g, at) { const e = this.W.get(id); if (e) e.w.sign(g, at); }   // (the finger and the rest, keys 1 to 7: main.js; slap: mooch-page.js)
  lying = () => true;
  update(dt, at, arms = () => null) { // at(who): the spot he sits at or null; arms(who): what his arms do there (main.js bodyAt)
    const seen = new Set(); this.list.length = 0; let made = false;
    for (const p of this.line.people.values()) {
      if (p.id === this.line.me.id) continue; const o = this.line.at(p.id); if (!o) continue; seen.add(p.id); let e = this.W.get(p.id); if (e && e.person !== p.person) { e.w.dispose(); this.W.delete(p.id); e = null; }
      if (!e) { if (made || !this.ready(p.person)) continue; made = true; e = { w: new Walker(p.person, p.name, this.scene, { low: true, seed: 5 + this.W.size }), person: p.person }; this.W.set(p.id, e); }
      const s = (o.deck && o.deck.sit) || at(p.id), D = o.deck && o.deck.on, home = D || this.scene; if (e.w.root.parent !== home) { home.add(e.w.root); e.w.scene0 = home; e.w.root.traverse((q) => { if (q.isSkinnedMesh) q.bindMode = D ? 'detached' : 'attached'; }); }   // (on the plane's wing, under the parachute: it carries him, he doesn't walk)
      e.w.b.four = o.go & 16 ? 1 : 0; e.w.b.cock = o.go & 64 ? Math.min(1, (e.w.b.cock || 0) + dt / 0.16) : Math.max(0, (e.w.b.cock || 0) - dt / 0.2);   /* (a coin up behind his head: people/jab.js) */ e.w.b.brace = (o.deck && o.deck.brace) || 0; e.w.move(dt, D ? o.deck : o, D ? () => o.deck.y : (x, z) => { const f = this.P.floorAt(x, z, o.y); return f && f.kind !== 'water' && Math.abs(f.y - o.y) < 0.6 ? f.y : o.y; }, s && s.kind ? s : s ? { kind: 'machine', w: 0.4, ...arms(p.id) } : null); if (e.air || (o.deck && o.deck.on)) { e.air = !!(o.deck && o.deck.on); e.w.shadow.visible = e.w.shadow2.visible = !e.air; } { e.lies = Math.max(0, (e.lies || 0) - dt); const on = (e.lies > 0 || o.go & 32) && this.lying(p.id), k0 = e.lk || 0, k = e.lk = on ? Math.min(1, k0 + dt * 5) : Math.max(0, k0 - dt * 0.75), r = e.w.root; if (r && (k > 0 || k0 > 0)) { const T = e.lt = (e.lt || 0) + dt, u = k * k * (3 - 2 * k), kick = Math.max(0, Math.sin(T * 1.7 + e.w.root.id)) ** 6, tw = u * (kick * Math.sin(T * 27) * 0.05 + (o.go & 1 ? Math.sin(T * 3.3) * 0.09 : 0)); r.quaternion.setFromAxisAngle(AX.set(Math.cos(o.yaw), 0, -Math.sin(o.yaw)), -1.45 * u + tw); r.position.set(o.x, o.y + 0.16 * u + Math.abs(tw) * 0.3, o.z).sub(P.set(o.x, o.y, o.z).applyQuaternion(r.quaternion)); if (k <= 0) { r.position.set(0, 0, 0); r.quaternion.identity(); } } } /* (he twitches, and heaves himself along) */ e.o = o; this.list.push({ id: p.id, x: o.x, y: o.y, z: o.z, yaw: o.yaw });
    }
    for (const [id, e] of this.W) if (!seen.has(id)) { e.w.dispose(); this.W.delete(id); }
  }
}
