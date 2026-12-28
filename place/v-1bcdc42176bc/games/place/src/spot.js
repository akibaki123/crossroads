// WHERE HE STOOD, so he comes back to it (save.js keeps it; main.js asks). Pure. Said in the room's own metres and by the room's name, so the house may be hung another way meanwhile.
import { BODY, WALL, push, roomAt, into, out, wrap } from './plan.js';
export const SPOT = { STEP: 0.2, EVERY: 4, MOVED: 0.4 };   // m between two places tried; s between two looks at where he is, and how far he must have gone for it to be written
const N = (v) => Math.round(v * 1000) / 1000;
// p: { x, z, yaw, pitch } in the house -> what is kept, or null (nowhere)
export function spotFor(H, p, hint, at = 0) { const r = roomAt(H, p.x, p.z, hint); if (!r || r.def.far) return null;   /* (nor the room that hangs on no door, rooms/kula: where he stood before it stays kept) */ const q = into(r, p.x, p.z); return { room: r.id, x: N(q[0]), z: N(q[1]), yaw: N(wrap((p.yaw || 0) - r.yaw)), pitch: N(p.pitch || 0), at }; }
// what is kept -> { x, z, yaw, pitch } in the house as it is now: there, or on the nearest free floor of that room one can walk out of; null when there is none (he comes in by the stairs): the room is
// gone or hangs nowhere, or it is a room without light (the passage behind the code: nobody should wake in the black).
export function comeBack(H, s) {
  const r = s && H.rooms.get(s.room); if (!r || ![s.x, s.z, s.yaw].every(Number.isFinite)) return null;
  const b = r.floors.reduce((a, f) => [Math.min(a[0], f.r[0]), Math.min(a[1], f.r[1]), Math.max(a[2], f.r[2]), Math.max(a[3], f.r[3])], [1e9, 1e9, -1e9, -1e9]); if (r.dark && (r.dark[2] - r.dark[0]) * (r.dark[3] - r.dark[1]) > 0.8 * (b[2] - b[0]) * (b[3] - b[1])) return null;
  const own = { rooms: new Map([[r.id, r]]) }, floor = (x, z) => r.floors.some((f) => x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]), free = (x, z, rad) => { if (!floor(x, z)) return false; const q = { x, z }; push(own, q, rad, () => true); return Math.hypot(q.x - x, q.z - z) < 0.01; };
  // the floor one gets to from its doors, all of them shut
  const D = SPOT.STEP, nx = Math.ceil((b[2] - b[0]) / D), nz = Math.ceil((b[3] - b[1]) / D), X = (i) => b[0] + (i + 0.5) * D, Z = (j) => b[1] + (j + 0.5) * D, seen = new Uint8Array(nx * nz), Q = [];
  const go = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz || seen[j * nx + i]) return; seen[j * nx + i] = 1; if (free(X(i), Z(j), BODY - 0.06)) { seen[j * nx + i] = 2; Q.push([i, j]); } };
  for (const n in r.doors) { const d = r.doors[n]; if (!d.to) continue; const x = d.x - Math.sin(d.yaw) * 0.45, z = d.z - Math.cos(d.yaw) * 0.45, i = Math.floor((x - b[0]) / D), j = Math.floor((z - b[1]) / D); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) go(i + a, j + c); }
  while (Q.length) { const [i, j] = Q.pop(); go(i + 1, j); go(i - 1, j); go(i, j + 1); go(i, j - 1); }
  const p = out(r, s.x, s.z), yaw = wrap(s.yaw + r.yaw), pitch = Number.isFinite(s.pitch) ? Math.max(-1, Math.min(0.8, s.pitch)) : 0, way = (x, z) => { const i = Math.floor((x - b[0]) / D), j = Math.floor((z - b[1]) / D); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (i + a >= 0 && i + a < nx && j + c >= 0 && j + c < nz && seen[(j + c) * nx + i + a] === 2) return true; return false; };
  if (free(p[0], p[1], BODY - 0.01) && way(...p)) return { x: p[0], z: p[1], yaw, pitch };
  let best = null, bd = 1e9; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (seen[j * nx + i] !== 2) continue; const d = Math.hypot(X(i) - p[0], Z(j) - p[1]); if (d < bd && free(X(i), Z(j), BODY)) { bd = d; best = { x: X(i), z: Z(j), yaw, pitch }; } }
  return best;
}
