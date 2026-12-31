// WHERE THE HOUSE'S CAT IS. She goes round the house on her own: a place to lie, a walk to the next one, all of it a sum of the clock everybody shares, so she is in the same spot on every screen and nothing is sent.
// Pure: test/house-charm.mjs walks the whole way and fails if a table, a wall or a chair stands in it.
import { out, floorAt } from '../plan.js';
const PI = Math.PI;
export const V = 0.62, HOP = 0.55;      // m/s; s of a jump
// a place: at [x, z] of the room, y over the room's own 0 (null: on the floor), yaw where her nose points, how she lies, how long; `to`: the way to the next place, room, x, z (and y, where she walks on something)
export const STAYS = [
  { id: 'fire', room: 'igre', at: [-3.34, -0.72], y: 0.045, yaw: PI / 2 + 0.2, pose: 'curl', stay: 150,
    to: [['igre', -3.33, 0.2, 0.045], ['igre', -3.33, 1.12, 0.045], ['igre', -2.86, 1.5], ['igre', -2.84, 2.34], ['igre', -0.7, 2.34], ['igre', 1.8, 2.42], ['igre', 2.87, 2.62], ['igre', 2.86, 3.6], ['predsoblje', 4.27, 2.62], ['predsoblje', 4.31, 2.24], ['predsoblje', 4.12, 1.97], ['predsoblje', 3.3, 1.6], ['predsoblje', 1.6, 1.3], ['predsoblje', -0.6, 1.5], ['ulaz', 0.2, 3.4], ['ulaz', 0.0, 1.6], ['ulaz', -0.55, 1.2]] },
  { id: 'stool', room: 'ulaz', at: [-0.93, 1.0], y: 0.632, yaw: PI / 2 + 0.35, pose: 'perch', stay: 130,
    to: [['ulaz', -0.5, 0.85], ['ulaz', 0.2, 0.3], ['stairs', 0.25, 0.9], ['stairs', 0.36, 0.1], ['stairs', 0.36, -2.7], ['stairs', 0.4, -3.1]] },
  { id: 'street', room: 'stairs', at: [0.24, -3.42], y: null, yaw: PI + 0.12, pose: 'sit', stay: 65,
    to: [['stairs', 0.38, -2.95], ['stairs', 0.36, -2.6], ['stairs', 0.36, 0.1], ['stairs', 0.2, 0.9], ['ulaz', 0.2, 0.4], ['ulaz', 0.2, 3.4], ['predsoblje', -0.6, 1.5], ['predsoblje', 0.35, 2.3], ['cards', -0.95, -2.3], ['cards', -1.2, -1.72], ['cards', -1.74, -1.1], ['cards', -1.74, 0.6], ['cards', -1.66, 1.32]] },
  { id: 'lamp', room: 'cards', at: [-1.42, 1.8], y: 1.228, yaw: PI - 0.45, pose: 'perch', stay: 120,
    to: [['cards', -1.66, 1.32], ['cards', -1.74, 0.6], ['cards', -1.74, -1.1], ['cards', -1.2, -1.72], ['cards', -0.95, -2.3], ['predsoblje', 0.35, 2.3], ['predsoblje', -0.6, 1.5], ['ulaz', 0.2, 3.4], ['ulaz', 0.9, 1.6], ['ulaz', 2.2, 1.35], ['arcade', -3.9, 1.21], ['arcade', -2.2, 1.3], ['arcade', -0.75, 3.4], ['arcade', -0.5, 6.0], ['arcade', 2.6, 6.6], ['arcade', 3.41, 8.6], ['sala', 0, 0.3], ['sala', 0.6, 1.3], ['sala', 2.6, 1.7], ['sala', 6.2, 2.9], ['sala', 6.6, 5.1], ['sala', 7.2, 5.5]] },
  { id: 'bench', room: 'sala', at: [7.73, 5.52], y: 0.462, yaw: -1.9, pose: 'curl', stay: 160,   // (she lay on the billiard table while it stood under a sheet)
    to: [['sala', 7.2, 5.5], ['sala', 6.6, 5.1], ['sala', 6.2, 2.9], ['sala', 2.6, 1.7], ['sala', 0.6, 1.3], ['sala', 0, 0.3], ['arcade', 3.41, 8.6], ['arcade', 2.6, 6.6], ['arcade', -0.5, 6.0], ['arcade', -0.75, 3.4], ['arcade', -2.2, 1.3], ['arcade', -3.9, 1.21], ['ulaz', 2.2, 1.35], ['ulaz', 0.9, 1.6], ['ulaz', 0.2, 3.4], ['predsoblje', -0.6, 1.5], ['predsoblje', 1.6, 1.3], ['predsoblje', 3.3, 1.6], ['predsoblje', 4.12, 1.97], ['predsoblje', 4.31, 2.24], ['predsoblje', 4.27, 2.62], ['igre', 2.86, 3.6], ['igre', 2.87, 2.62], ['igre', 1.8, 2.42], ['igre', -0.7, 2.34], ['igre', -2.84, 2.34], ['igre', -2.86, 1.5], ['igre', -3.33, 1.12, 0.045], ['igre', -3.33, 0.2, 0.045]] },
];
// with the club (?klub): no lobby and no card room; the bookcase is on the hall's wall, and she goes the long way round to the stool by the counter and the street. The hall's bench is her place on the way back
const BY = (i) => STAYS.find((s) => s.id === i), OVER = [['igre', -3.33, 0.2, 0.045], ['igre', -3.33, 1.12, 0.045], ['igre', -2.86, 1.5], ['igre', -2.84, 2.34], ['igre', -0.7, 2.34], ['igre', 1.8, 2.42], ['igre', 2.87, 2.62], ['igre', 2.86, 3.6], ['sala', -4.52, 3.42], ['sala', -4.14, 3.46], ['sala', -3.5, 3.8]], HALL = [['sala', 0.1, 4.45], ['sala', 0.9, 3.6], ['sala', 0.6, 1.3], ['sala', 0, 0.3], ['arcade', 3.41, 8.6], ['arcade', 2.6, 6.6], ['arcade', -0.5, 6.0], ['arcade', -0.75, 3.4], ['arcade', -2.2, 1.3], ['arcade', -3.9, 1.21], ['ulaz', 2.2, 1.35], ['ulaz', 0.9, 1.6]], back = (L) => [...L].reverse();
export const CLUB_STAYS = [
  { ...BY('fire'), to: [...OVER, ...HALL, ['ulaz', 0.0, 1.7], ['ulaz', -0.75, 2.05]] },
  { ...BY('stool'), at: [-1.07, 2.4], yaw: PI + 0.35, to: [['ulaz', -0.75, 2.05], ['ulaz', 0.1, 1.2], ['ulaz', 0.2, 0.3], ['stairs', 0.25, 0.9], ['stairs', 0.36, 0.1], ['stairs', 0.36, -2.7], ['stairs', 0.4, -3.1]] },
  { ...BY('street'), to: [['stairs', 0.38, -2.95], ['stairs', 0.36, -2.6], ['stairs', 0.36, 0.1], ['stairs', 0.2, 0.9], ['ulaz', 0.2, 0.4], ...back(HALL).slice(0, -2), ['sala', 2.6, 1.7], ['sala', 6.2, 2.9], ['sala', 6.6, 5.1], ['sala', 7.2, 5.5]] },
  { ...BY('bench'), to: [['sala', 7.2, 5.5], ['sala', 6.6, 5.1], ['sala', 6.2, 2.9], ['sala', 2.6, 1.7], ['sala', 0.9, 3.6], ['sala', 0.1, 4.45], ...back(OVER)] },
];
export const staysOf = (H) => (H.rooms.has('klub') ? CLUB_STAYS : STAYS);
// H: planHouse(...). Gives { P: how long one round takes, L: the pieces of it, at(t) }; null where a room she goes to isn't on this map
export function wayOf(H, S = staysOf(H)) {
  for (const q of S) for (const n of [q.room, ...q.to.map((w) => w[0])]) if (!H.rooms.has(n)) return null;
  const pt = (room, x, z, y) => { const r = H.rooms.get(room), p = out(r, x, z); return { room, x: p[0], z: p[1], y: y == null ? null : r.y + y }; }, floor = (p) => p.y ?? floorAt(H, p.x, p.z) ?? 0, L = []; let t = 0;
  S.forEach((q, i) => { const nx = S[(i + 1) % S.length], r = H.rooms.get(q.room), here = pt(q.room, ...q.at, q.y), W = [here, ...q.to.map((w) => pt(...w)), pt(nx.room, ...nx.at, nx.y)]; L.push({ k: 'stay', t0: t, t1: (t += q.stay), q, p: { ...here, y: floor(here) }, yaw: q.yaw + r.yaw });
    for (let j = 0; j < W.length - 1; j++) { const a = W[j], b = W[j + 1], ya = floor(a), yb = floor(b), d = Math.hypot(b.x - a.x, b.z - a.z), hop = (a.y != null) !== (b.y != null); L.push({ k: hop ? 'hop' : 'go', t0: t, t1: (t += hop ? HOP : Math.max(0.05, d / V)), a: { ...a, y: ya }, b: { ...b, y: yb }, on: a.y != null && b.y != null, d }); } });
  const P = t, spot = (u) => { u = ((u % P) + P) % P; let i = 0; while (i < L.length - 1 && L[i].t1 <= u) i++; const s = L[i]; if (s.k === 'stay') return { s, i, u, x: s.p.x, y: s.p.y, z: s.p.z, room: s.p.room }; const k = (u - s.t0) / (s.t1 - s.t0), x = s.a.x + (s.b.x - s.a.x) * k, z = s.a.z + (s.b.z - s.a.z) * k, room = k < 0.5 ? s.a.room : s.b.room; return { s, i, u, k, x, z, room, y: s.k === 'hop' ? s.a.y + (s.b.y - s.a.y) * (s.b.y > s.a.y ? 1 - (1 - k) ** 2 : k * k) + 0.16 * 4 * k * (1 - k) : s.on ? s.a.y + (s.b.y - s.a.y) * k : floorAt(H, x, z) ?? s.a.y }; };
  // yaw: the way she goes, corners taken round; still: s since she lay down, left: s till she gets up
  const at = (t) => { const o = spot(t), s = o.s; if (s.k === 'stay') return { ...o, pose: s.q.pose, id: s.q.id, yaw: s.yaw, still: o.u - s.t0, left: s.t1 - o.u, go: 0 }; const a = spot(o.u - 0.22), b = spot(o.u + 0.22), dx = b.x - a.x, dz = b.z - a.z; if (s.k === 'go') { let y = 0, n = 0; for (let k = -3; k <= 3; k++) { const q = spot(o.u + k * 0.08); if (q.s.k === 'go') { y += q.y; n++; } } o.y = y / n; }   // (a step is not a wall: up and down it in a stride)
    return { ...o, pose: 'stand', id: null, yaw: Math.atan2(dx, dz), go: 1, hop: s.k === 'hop' ? o.k : null, up: s.k === 'hop' ? Math.sign(s.b.y - s.a.y) : 0, steep: Math.hypot(dx, dz) > 0.05 && s.k === 'go' ? Math.atan2(b.y - a.y, Math.hypot(dx, dz)) : 0 }; };
  return { P, L, at };
}
