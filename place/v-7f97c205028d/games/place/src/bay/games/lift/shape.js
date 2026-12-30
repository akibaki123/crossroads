// The tower in numbers, in the spot's own frame (metres, +z the street): where one stands and what one can't walk through. Pure: the check walks it in Node.
//   shaft with the glass cab to the left, a landing at every floor to its right, the stairs before the lowest one, the container of foam under the shaft, the ways down beyond the landings
export const X0 = -1.5, X1 = 0.6, Z0 = -0.45, Z1 = 1.75, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, X2 = 1.7, H0 = 1.2, H = 2.0, FLOORS = 5, HIGH = 13.28, DOOR = 0.55, R = 0.28;
export const BIN = { x0: X0 - 0.02, x1: X1 - 0.02, z0: Z0 - 0.05, z1: 2.55, h: 0.98 }, FOAM = 0.5, STAIR = { x0: 0.64, x1: 1.7, z0: Z1, z1: 3.05 }, yOf = (k) => H0 + k * H;
// how one gets down from each landing: 1, 2 a rope; 3, 4 the builders' rubble chute; 5 the golden bucket
export const LANES = { rope: { x: 1.98, z: -0.12 }, chute: { x: 2.17, z: 0.53 }, crate: { x: 2.17, z: 1.3 } }, wayOf = (k) => (k < 1 ? null : k < 3 ? 'rope' : k < 5 ? 'chute' : 'crate');
export const levelOf = (y) => { const k = Math.floor((y - H0 + 0.35) / H); return k < 0 || k > FLOORS ? -1 : k; };
const SIDE = 0.15, within = (v, a, b) => v > a && v < b;
// C: the cab as it is just now on this page: { y its floor, door 0 shut..1 open, hole: which half hangs open (-1 none), pane: the glass between the halves is up, side: mine (-1: no matter), mine: it is I who rides, free: nobody does, falling: I fall }
// the highest floor not over `up`, or null
export function floorAt(C, x, z, up) {
  let b = null; const put = (y) => { if (y <= up && (b === null || y > b)) b = y; };
  if (within(x, X0 - 0.05, X1 + 0.02) && within(z, Z0 - 0.05, Z1 + 0.05) && !(C.hole >= 0 && (x >= CX ? 1 : 0) === C.hole)) put(C.y);
  if (within(x, BIN.x0, BIN.x1) && within(z, BIN.z0, BIN.z1)) put(FOAM);
  if (within(x, X1 - 0.02, X2 + 0.3) && within(z, Z0, Z1 + 0.02)) for (let k = 0; k <= FLOORS; k++) put(yOf(k));
  if (within(x, STAIR.x0, STAIR.x1) && z >= STAIR.z0 && z < STAIR.z1) put(H0 * (STAIR.z1 - z) / (STAIR.z1 - STAIR.z0));
  return b;
}
export const doorOpen = (C, k) => C.door > 0.7 && Math.abs(C.y - yOf(k)) < 0.25 && (C.mine || (k === 0 && C.free));
export function blocked(C, x, z, y, r = R) {
  if (x < X0 - 0.6 || x > 3 || z < Z0 - 0.6 || z > 3.7 || y > HIGH + 1 || y < -1) return false; const k = levelOf(y);
  if (x > X0 - 0.12 && x <= X1 && z > Z0 - 0.12 && z < Z1 + 0.12 && y > BIN.h - 0.2) { // in the shaft
    if (x < X0 + r || z < Z0 + r || z > Z1 - r) return true; if (x > X1 - r && !(k >= 0 && !C.falling && doorOpen(C, k) && Math.abs(z - CZ) < DOOR - 0.12)) return true;
    return C.pane && C.side >= 0 && y > C.y - 0.2 && y < C.y + 1.4 && (C.side ? x < CX + 0.13 : x > CX - 0.13);
  }
  if (k >= 0 && x > X1 && x < X2 + 0.35 && z > Z0 - 0.2 && z < Z1 + 0.05) { // on a landing
    if (x < X1 + r && !(doorOpen(C, k) && Math.abs(z - CZ) < DOOR - 0.12)) return true; if (z < Z0 + 0.22) return true;
    if (z > Z1 - 0.22 && !(k === 0 && x > STAIR.x0 + SIDE && x < STAIR.x1 - SIDE)) return true; const w = LANES[wayOf(k)]; return x > X2 - 0.22 && !(w && Math.abs(z - w.z) < 0.36);
  }
  if (y > H0 + 0.6 && z < Z1 + 0.05) return false;
  if (z > Z1 - 0.05 && z < STAIR.z1 && x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.1 && y > 0.12) return x < STAIR.x0 + SIDE || x > STAIR.x1 - SIDE;   // on the stairs
  // (the container's front is level with the rail's end: no corner between them to be caught in on the way back from the foam)
  const box = (a, b, c, d) => x > a - r && x < b + r && z > c - r && z < d + r; if (y > 1.6) return false;
  if (box(BIN.x0, BIN.x1, BIN.z0, STAIR.z1 - 0.1) || box(X1 - 0.05, X2 + 0.02, Z0, Z1) || (z > Z1 - r && z < STAIR.z1 - 0.1 + r && ((x > STAIR.x0 - 0.04 - r && x < STAIR.x0 + SIDE) || (x > STAIR.x1 - SIDE && x < STAIR.x1 + 0.04 + r)))) return true;
  return Math.hypot(x - LANES.chute.x, z - LANES.chute.z) < 0.3 + r || box(LANES.crate.x - 0.3, LANES.crate.x + 0.3, LANES.crate.z - 0.34, LANES.crate.z + 0.34);
}
// is somebody in the cab (or in the shaft at its height)
export const aboard = (C, x, z, y) => x < X1 - 0.12 && x > X0 && z > Z0 && z < Z1 && Math.abs(y - C.y) < 0.9;
// the way down from landing k, from where he stands: points in the spot's frame, seconds, where his feet are at the end
export function wayDown(k, x, z) {
  const w = wayOf(k), y = yOf(k), L = LANES[w]; if (w === 'rope') return { kind: w, secs: 0.5 + k * 0.62, points: [[x, y, z], [L.x + 0.12, y + 0.05, L.z], ...Array.from({ length: k + 1 }, (_, i) => [L.x + 0.14, y * (1 - (i + 1) / (k + 1)), L.z]), [2.9, 0, -0.3]] };
  if (w === 'chute') { const a = chute().filter((p) => p[1] < y - 0.25); return { kind: w, secs: 0.9 + k * 0.42, points: [[x, y, z], [L.x - 0.12, y + 0.12, L.z], ...a.map((p) => [p[0], p[1] - 0.15, p[2]]), [3.1, 0.02, 0.75], [3.35, 0, 1.1]] }; }
  return { kind: w, secs: 6.4, points: [[x, y, z], [L.x, y + 0.1, L.z], [L.x, y + 0.1, L.z], ...Array.from({ length: 8 }, (_, i) => [L.x, y - (y - 0.14) * (i + 1) / 8, L.z]), [L.x, 0.14, L.z], [2.95, 0, 1.7]] };
}
// the middle of the chute's pipe from the top down
export const chute = () => { const { x, z } = LANES.chute, top = yOf(4) + 0.55, L = []; for (let y = top; y > 2.0; y -= 1) L.push([x, y, z]); L.push([x + 0.03, 1.75, z], [x + 0.22, 1.1, z + 0.05], [x + 0.55, 0.66, z + 0.12]); return L; };
