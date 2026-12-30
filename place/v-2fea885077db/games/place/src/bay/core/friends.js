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
  down(id) { const e = this.W.get(id); if (e) e.lies = 4.6; }   // something has thrown him down: he lies till he wakes up at the door (core/hurt.js on his own page)
  update(dt, at) { // at(who): the spot he sits at or null
    const seen = new Set(); this.list.length = 0; let made = false;
    for (const p of this.line.people.values()) {
      if (p.id === this.line.me.id) continue; const o = this.line.at(p.id); if (!o) continue; seen.add(p.id); let e = this.W.get(p.id); if (e && e.person !== p.person) { e.w.dispose(); this.W.delete(p.id); e = null; }
      if (!e) { if (made || !this.ready(p.person)) continue; made = true; e = { w: new Walker(p.person, p.name, this.scene, { low: true, seed: 5 + this.W.size }), person: p.person }; this.W.set(p.id, e); }
      const s = (o.deck && o.deck.sit) || at(p.id), D = o.deck && (o.deck.on || this.P.sockets.bingo), home = D || this.scene; if (e.w.root.parent !== home) { home.add(e.w.root); e.w.scene0 = home; e.w.root.traverse((q) => { if (q.isSkinnedMesh) q.bindMode = D ? 'detached' : 'attached'; }); }   // (on the boat he is the boat's: it carries him, he doesn't walk)
      e.w.b.four = o.go & 16 ? 1 : 0; e.w.b.brace = (o.deck && o.deck.brace) || 0; e.w.move(dt, D ? o.deck : o, D ? () => o.deck.y : (x, z) => { const f = this.P.floorAt(x, z, o.y); return f && f.kind !== 'water' && Math.abs(f.y - o.y) < 0.6 ? f.y : o.y; }, s && s.kind ? s : s && D ? { kind: 'seat', x: o.deck.x, y: o.deck.y, z: o.deck.z, yaw: o.deck.yaw, h: 0.49, table: 0.78, cards: 0 } : s ? { kind: 'machine', w: 0.4 } : null); if (e.air || (o.deck && o.deck.on)) { e.air = !!(o.deck && o.deck.on); e.w.shadow.visible = e.w.shadow2.visible = !e.air; } if (e.lies > 0) { e.lies -= dt; const r = e.w.root; if (r) { const k = Math.min(1, (4.6 - e.lies) * 5, e.lies * 1.6); r.quaternion.setFromAxisAngle(AX.set(Math.cos(o.yaw), 0, -Math.sin(o.yaw)), -1.45 * k); r.position.set(o.x, o.y + 0.16 * k, o.z).sub(P.set(o.x, o.y, o.z).applyQuaternion(r.quaternion)); if (e.lies <= 0) { r.position.set(0, 0, 0); r.quaternion.identity(); } } } e.o = o; this.list.push({ id: p.id, x: o.x, y: o.y, z: o.z, yaw: o.yaw });
    }
    for (const [id, e] of this.W) if (!seen.has(id)) { e.w.dispose(); this.W.delete(id); }
  }
}
