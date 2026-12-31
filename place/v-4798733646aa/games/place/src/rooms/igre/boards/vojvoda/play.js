// The table while VOJVODA lies on it: the sheet with the world, two more cushions, and how whoever sits there sits (himself, the others, the ones from the house the war's bots are). Nothing is played here: the door takes him into the game.
import { cushion } from '../../nest.js';
import { Sitter, aim } from '../../table/body.js';
import { TABLE } from '../../table/seats.js';
import * as THREE from 'three';
import { spot } from '../../table/seats.js';
import { sheet } from './box.js';
import { PLACES, KEY, T } from './place.js';
const S0 = new THREE.Matrix4(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// cross-legged on his cushion (in a corner with his knees up before him, so they don't meet his neighbours'), his hands in his lap, a little bent over the map; the head is where he really looks
class Sat extends Sitter {
  constructor(r, p, gaze) { super(r, 0); const q = spot(r, p.x, p.z); this.x = q[0]; this.z = q[1]; this.yaw = wrap(p.yaw + r.yaw); this.k = p.k; this.cross = !p.corner; this.gaze = gaze; }
  of(id) { return { kind: 'seat', x: this.x, y: this.y, z: this.z, yaw: this.yaw, h: TABLE.cushion, table: TABLE.top, cards: 0, cross: this.cross, pose: (b, p) => this.pose(b, p, id), arm: (b, a, i, g, rt) => this.arm(b, a, i, g, rt) }; }
  pose(b, p, id) { if (b.sit < 0.5) return; const B = b.B; S0.makeRotationY(b.yaw).setPosition(this.x, this.y + TABLE.cushion + 0.08 - B.hipY, this.z); p.lean = 0.16 + 0.05 * Math.sin(b.T * 0.23 + this.k * 2) - B.leanRest; p.twist = 0; p.side = 0; const [y, q] = this.gaze(id, this, b.T); aim(b, p, S0, y, q); }
  arm(b, a, i, g, rt) { if (b.sit < 0.7) return null; if (b.sg && (i === 1 || b.sg.g === 'clap')) return undefined; const s = i ? -1 : 1, B = b.B; g.on = 1; g.W.set(s * 0.13, 0, this.cross ? 0.27 : 0.31).applyMatrix4(rt); g.W.x += this.x; g.W.z += this.z; g.W.y = this.y + TABLE.cushion + (this.cross ? 0.16 : 0.27) + B.armR1 + Math.max(0, B.belly - 0.12) * 0.5; g.Z.set(-s * 0.75, -0.25, 0.7).applyMatrix4(rt).normalize(); g.Y.set(0, 1, 0.35).applyMatrix4(rt).normalize(); g.pole.set(s * 0.5, -0.75, -0.35).applyMatrix4(rt); g.shape = 'rest'; return g; }
}
export function warAt(kit, { frame: r }) {
  const base = kit.uses.filter((u) => u.table === KEY), door = kit.door(), gaze = (id, S, t) => { const o = id && door.at && !/^bot/.test(id) ? door.at(id, 0) : null; return o ? [o.yaw, o.pitch] : [S.yaw + 0.3 * Math.sin(t * 0.21 + S.k * 1.7), -0.5 + 0.1 * Math.sin(t * 0.33 + S.k)]; };
  const sit = PLACES.map((p) => new Sat(r, p, gaze)); base.forEach((u) => { u.does = (id) => sit[u.seat].of(id); });
  const map = kit.mover(T.at[0], T.floor, T.at[1], T.turn, (o) => sheet(o, kit.art, TABLE.top)), extra = PLACES.filter((p) => p.corner).map((p) => kit.mover(T.at[0] + p.x * 1.02, T.floor + 0.09, T.at[1] + p.z * 1.02, p.yaw, (o) => cushion(o, 0.5, 0.21, 0.5, { color: 0x6a4a72, sag: 0.25, n: 6, m: 5 })));
  const show = (on) => { map.visible = on; for (const m of extra) m.visible = on; }; show(false);
  const busy = () => door.sitting(KEY).length > 0;
  return { id: T.id, play: {}, busy, taken: () => false, credits: () => null, cast: () => [], see() {}, on() {}, frame() {}, show: () => show(true), hide: () => show(false) };
}
