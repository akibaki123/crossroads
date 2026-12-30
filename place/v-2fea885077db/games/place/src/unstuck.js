// STUCK (his 29 Dec 17:54: "add a dedicated button for unstuck ... something that nudges you a bit to side"): BACKSPACE, in the house and in the casino town. Pure: the check asks it.
//   freeSpot(at: { x, y, z, yaw }, stand(x, z, y, wide) -> his height there | null, n) -> { x, y, z } | null    n: which press in a row (1..): the nearest free ground to the side of him from which one can really walk away; each press more, a step farther
//   Presses: which press this is (again within 7 s, near where he was: the next one). Notice: he pushes in two directions or more and gets nowhere -> true once: say which key it is
export const ROOMY = { cell: 0.3, cells: 500, near: 0.35, far: 5.5, ring: 0.15, again: 7, tries: 4 };   // m a cell; so many cells one must be able to walk to from there (45 m2: never behind a wall into a dead corner; the house, with its small rooms and doors, asks for fewer); how near and far it looks; s; after so many presses: back where one comes in
export const roomy = (x, z, y, stand, most) => { const seen = new Set(['0,0']), L = [[0, 0, y]], c = ROOMY.cell; for (let i = 0; i < L.length && L.length < most; i++) { const [a, b, h] = L[i]; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + p) + ',' + (b + q); if (seen.has(k)) continue; seen.add(k); const g = stand(x + (a + p) * c, z + (b + q) * c, h, false); if (g != null) L.push([a + p, b + q, g]); } } return L.length >= most; };
export function freeSpot(at, stand, n = 1, cells = ROOMY.cells) {
  const from = ROOMY.near + (n - 1) * 1.3, side = [90, -90, 65, -65, 115, -115, 140, -140, 40, -40, 180, 20, -20, 0];
  for (let d = from; d <= from + ROOMY.far; d += ROOMY.ring) for (const s of side) { const a = at.yaw + s * Math.PI / 180, x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d, y = stand(x, z, at.y, true); if (y != null && roomy(x, z, y, stand, cells)) return { x, y, z }; }
  return null;
}
export class Presses { constructor() { this.n = 0; this.t = -99; this.at = null; } press(t, me) { const on = this.at && t - this.t < ROOMY.again && this.n < ROOMY.tries && Math.hypot(me.x - this.at.x, me.z - this.at.z) < 7; if (!on) { this.n = 0; this.at = { x: me.x, y: me.y, z: me.z, yaw: me.yaw }; } this.t = t; return ++this.n; } }
export class Notice {
  constructor() { this.clear(0, 0); } clear(x, z) { this.x = x; this.z = z; this.t = 0; this.dirs = new Set(); this.told = false; }
  frame(dt, me, f, r) { if (Math.hypot(me.x - this.x, me.z - this.z) > 0.35) this.clear(me.x, me.z); if (!f && !r) return false; this.t += dt; this.dirs.add(Math.round((me.yaw + Math.atan2(-r, f)) / (Math.PI / 4)) & 7); if (this.told || this.t < 1.8 || this.dirs.size < 2) return false; return (this.told = true); }
}
