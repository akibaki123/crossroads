// THE BOXES AS THEY ARE SEEN: standing on the shelf, in somebody's two hands, on a table. Where each belongs is the room's state (boxes.js); here it goes from one place to the next. A chess box is its own board:
// closed, two halves hanging from the hinge; on the table it stands there a moment and falls open, the fields up.
import * as THREE from 'three';
import { out } from '../../plan.js';
import { Pile } from '../../kit/mesh.js';
import { TABLE, SEATS, spot } from './table/seats.js';
import { BACK, TABLES, frameOf } from './pieces.js';
import { BOXES } from './boxes.js';
import { DEEP, THICK, WIDE, halfGeo } from './boards/sah/look.js';
import { gameBox } from './things.js';
import { warBox, BOX as WAR } from './boards/vojvoda/box.js';
import { towerBox, BOX as TOWER } from './boards/toranj/box.js';
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(1, 1, 1), O = [0, 0, 0];
export const HANDS = { ahead: 0.6, y: 1.13, tilt: -1.22 };     // a carried box: how far before him its far edge is, how high (over his feet), how flat it lies on his hands: he sees over it where he goes
// HOW EACH GAME'S BOX LOOKS, but for the chess, which is its own board. w wide, h high as it stands on the shelf; draw(pile, art): standing upright, its middle at 0 0 0, the picture to +z; by: where it lies while its game
// is on a table (in the table's own metres, on the floor beside it; low: for a table on the open floor)
export const LOOKS = {
  toranj: { ...TOWER, draw: towerBox, by: [0.76, 0.76], low: [-0.72, 0.5] },
  vojvoda: { ...WAR, draw: warBox, by: [0.78, -0.78], low: [-0.72, 0.5] },
  bezi: { w: 0.35, h: 0.35, d: 0.075, draw: gameBox, by: [0.76, 0.76], low: [-0.72, 0.5] },
};
const HIGH = { sah: DEEP }, HALF = { sah: WIDE / 2 }; for (const g in LOOKS) { HIGH[g] = LOOKS[g].h; HALF[g] = LOOKS[g].w / 2; }
const kit0 = (B) => B.kit.eye();   // (his own goes with his eyes: his body turns a little after them)
export class Boxes {
  constructor(kit) {
    this.kit = kit; this.r = kit.room; this.names = Object.keys(BOXES); this.A = this.names.map((b) => ({ b, g: BOXES[b].game, at: null, from: null, t: 9, x: 0, y: 0, z: 0, yaw: 0, tilt: 0, open: 0 })); this.F = Object.fromEntries(TABLES.map((T) => [T.id, frameOf(kit.room, T)]));
    const inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, kit.mat, n); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); kit.group.add(m); return m; };
    this.half = inst(halfGeo(), this.names.filter((b) => BOXES[b].game === 'sah').length * 2); this.lids = Object.fromEntries(this.names.filter((b) => LOOKS[BOXES[b].game]).map((b) => { const p = new Pile(); LOOKS[BOXES[b].game].draw(p, kit.art); return [b, inst(p.geometry((x, y, z, nx, ny, nz, q) => { q[0] = q[1] = q[2] = 0.75 + 0.25 * ny; return q; }), 1)]; })); this.held = new Map();
  }
  // where box a belongs: the middle of its top edge (chess: the hinge), which way it looks, how it leans back, how far open. s: the room's state
  goal(a, s) {
    const r = this.r, w = s.box[a.b], h = HIGH[a.g]; if (!w) { const [x, y, d, lean] = BOXES[a.b].shelf, p = out(r, x, BACK - d); return { x: p[0], y: r.y + y + h, z: p[1], yaw: r.yaw + PI, tilt: -lean, open: 0 }; }
    const F = this.F[w]; if (F) { const top = F.y + TABLE.pit + TABLE.top; if (a.g === 'sah') return { x: F.x, y: top + THICK, z: F.z, yaw: F.yaw + SEATS[TABLES.find((q) => q.id === w).pair[0]].a, tilt: 0, open: 1 }; const T = TABLES.find((q) => q.id === w), k = T.kind === 'low' ? LOOKS[a.g].low : LOOKS[a.g].by, p = spot(F, ...k); return { x: p[0], y: F.y + TABLE.pit + LOOKS[a.g].d / 2 + 0.005, z: p[1], yaw: F.yaw + 0.7, tilt: -PI / 2, open: 1 }; }
    const b = this.kit.body(w), o = b && b.b; if (!o) return null; const my = b.b.mine, e = my && kit0(this), yaw = e ? e.yaw : o.yaw, c = Math.cos(yaw), n = Math.sin(yaw), d = HANDS.ahead + Math.min(0.12, b.b.B.belly * 0.35), bob = Math.min(1, o.v) * 0.008 * Math.sin(o.ph * PI * 4); return { x: o.x + n * d, y: o.y + HANDS.y + bob, z: o.z + c * d, yaw: yaw + PI, tilt: HANDS.tilt, open: 0, who: w, body: b };
  }
  // on(box, from, to): it has got somewhere
  frame(dt, s, first) {
    const kit = this.kit, still = new Set(); let hi = 0;
    for (const a of this.A) {
      const w = s.box[a.b], g = this.goal(a, s) || a.last; if (!g) continue; a.last = g; if (a.at !== w) { const far = a.at == null || first || Math.hypot(a.x - g.x, a.z - g.z) > 2.6; a.from = far ? null : { x: a.x, y: a.y, z: a.z, yaw: a.yaw, tilt: a.tilt, open: a.open }; a.t = far && (a.at == null || first) ? 9 : 0; if (a.at != null && !first) this.moved(a, a.at, w); a.at = w; }
      a.t += dt; const k = a.from ? ease(a.t / 0.34) : 1, f = a.from || g; a.x = f.x + (g.x - f.x) * k; a.z = f.z + (g.z - f.z) * k; a.y = f.y + (g.y - f.y) * k; a.yaw = f.yaw + wrap(g.yaw - f.yaw) * k; a.tilt = f.tilt + (g.tilt - f.tilt) * k; const u = g.open ? clamp((a.t - 0.3) / 0.36, 0, 1) : 1 - clamp(a.t / 0.2, 0, 1), was = g.open ? 0 : f.open || 0; a.open = g.open ? u * u : was * u;
      if (g.open && a.g === 'sah') a.y += Math.sin(PI * clamp(a.t / 0.34, 0, 1)) * (a.from ? 0.12 : 0); if (g.open && a.g === 'sah' && a.t > 0.66 && !a.lain) { a.lain = true; if (a.t < 1.5) kit.sound('setDown', ...this.inRoom(a.x, a.z)); } if (!g.open) a.lain = false;
      if (g.body) { still.add(g.body); const B = g.body.b; B.load = { w: HALF[a.g], y: a.y - HIGH[a.g] * 0.55 * Math.cos(a.tilt) - 0.02, ahead: Math.hypot(a.x - B.x, a.z - B.z) + HIGH[a.g] * 0.55 * Math.sin(a.tilt), k }; this.held.set(g.body, a); }
      kit.light(a.x, a.y + 0.12, a.z, 0, 1, 0, O); const dim = Math.max(1, 0.5 / Math.max(0.02, (O[0] + O[1] + O[2]) / 3)), l0 = O[0] * dim, l1 = O[1] * dim, l2 = O[2] * dim;   // (in the dark of the room it is still to be seen what he carries)
      if (a.g === 'sah') { const th = (1 - a.open) * PI / 2, sn = Math.sin(th), cs = Math.cos(th), lift = a.open > 0 || g.open ? DEEP * sn + THICK * cs - THICK : 0; for (const side of [0, 1]) { _e.set(a.tilt, a.yaw, 0); _q.setFromEuler(_e); _m.compose(_p.set(a.x, a.y + lift, a.z), _q, _s); _e.set(th, side ? PI : 0, 0); _q.setFromEuler(_e); _n.compose(_p.set(0, 0, (side ? -1 : 1) * (THICK + 0.001) * sn), _q, _s); this.half.setMatrixAt(hi, _m.multiply(_n)); this.half.instanceColor.setXYZ(hi, l0, l1, l2); hi++; } }
      else { const L = this.lids[a.b]; _e.set(a.tilt, a.yaw, 0); _q.setFromEuler(_e); _m.compose(_p.set(a.x, a.y, a.z), _q, _s); _n.makeTranslation(0, -HIGH[a.g] / 2 * (1 - a.open), 0); L.setMatrixAt(0, _m.multiply(_n)); L.instanceColor.setXYZ(0, l0, l1, l2); L.instanceMatrix.needsUpdate = L.instanceColor.needsUpdate = true; }
    }
    for (const w of [...this.held.keys()]) if (!still.has(w)) { w.b.load = null; this.held.delete(w); } this.half.instanceMatrix.needsUpdate = this.half.instanceColor.needsUpdate = true;
  }
  inRoom(x, z) { const r = this.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw), dx = x - r.x, dz = z - r.z; return [dx * c - dz * s, dx * s + dz * c]; }
  moved(a, from, to) { const g = a.last, at = this.inRoom(g.x, g.z); if (!this.F[to]) this.kit.sound(to ? 'paper' : 'setDown', ...at); void from; }
}
