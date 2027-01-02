// THE HOLOGRAM WATCH FOR WHOEVER SITS AT A TABLE, on his page, for any game that is played in the room itself (its rule: cheat.js; what being caught means is the game's). The game makes one, gives it the keys, clicks and wheel first,
// and draws from `eye` while `up`. main.js asks the game's play for `watch` and lets it live while he sits (step, shoot).
//   the wheel (Q, held/table.js) brings the wrist up and puts it down · click the hologram · wheel the next friend · POINT (X) with the look or the mouse on somebody at the table
// And it shows him the hologram of whoever cheats beside him: the real picture, as clear as the cheat has it (his 31 Dec: "no need for a blur").
import * as THREE from 'three';
const _v = new THREE.Vector3();
export const POINT = 'KeyX';
export class SeatedWatch {
  // o: { pic(on): the game puts what only the hologram shows (the lifted cards' faces) there and takes it away again, watch: the page's HoloWatch, door, body(id) -> his Walker, mates() -> ids of who sits at the table with him, cam }
  constructor(o) { Object.assign(this, o); this.eye = null; this.at = null; }
  get up() { return this.watch.up; } get open() { return this.watch.open; }
  set(on) { if (on === this.up) return; if (!on) this.watch.put(); else { this.watch.was = false; this.watch.raise(); } }
  click() { if (!this.up) return false; this.watch.press(); return true; }
  wheel(by) { if (!this.up) return false; this.watch.turn(by); return true; }
  down() { if (this.up) this.watch.put(); this.watch.was = false; this.watch.witness = this.watch.bare = null; }
  // x y: where on the screen his finger would go (-1..1): the one at the table who is there, or null
  aim(x, y) { let best = null, bd = 0.3; for (const id of this.mates()) { const w = this.body(id); if (!w) continue; for (const [p, k] of [[w.b.k.hc, 1], [w.b.k.neck.elements, 0.9]]) { if (Array.isArray(p) || p.length) _v.set(p[12], p[13] - 0.2, p[14]); else _v.copy(p); _v.project(this.cam); if (_v.z > 1) continue; const d = Math.hypot((_v.x - x) * this.cam.aspect, _v.y - y) * k; if (d < bd) { bd = d; best = id; } } } return this.at = best; }
  // every picture: whose hologram beside him is alight
  frame() { let w = null; for (const id of this.mates()) { const h = this.door.holoOf(id); if (h && h.o) { w = id; break; } } this.watch.witness = w; this.watch.bare = this.pic || null; return w; }
}
