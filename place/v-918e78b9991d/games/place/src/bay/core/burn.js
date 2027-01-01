// THE ISLAND'S LAVA BURNS (their 1 Jan: "when you walk over you should like burn a bit do a animation of insta jump off. so you cant stand on it. it always pushes you away with a light burn").
// Whoever's foot comes onto it hops off at once: a hiss, smoke from his shoes, the edge of the picture warm for a moment. It takes nothing from him. Pure: the check walks it in Node.
// heatOf(flows, pools, S): the lava as it is drawn (island.js, stones.js) -> hot(x, z, y, more = 0): is a foot at y on it (metres; more: m of room kept round it). A grate or a slab over it lies higher, so there one walks.
// offIt({ place, hot, x, z, y, from }): -> { at: [x, y, z], secs, arc } the hop: to the nearest ground that is cool, free, not the sea and not a ledge lower; of two about as near, the one on the side he came from. null: none.
export const BURN = { UNDER: 0.17, OVER: 0.5, ROOM: 0.7, FAR: 7, AGAIN: 0.25, SHOW: 1.5 };   // m his foot may be over it, or in it; what is kept clear round where he lands; how far is looked; s before it can have him again; s the smoke goes on
export function heatOf(flows, pools, S = 1) {
  const L = []; for (const { pts, w } of flows) for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = pts.length - 1, k = (j) => (typeof w === 'function' ? w(j / n) : w) / 2 * S; L.push([a[0] * S, a[1] * S, a[2] * S, b[0] * S, b[1] * S, b[2] * S, k(i), k(i + 1)]); }
  const B = new Map(), C = 2, key = (i, j) => i * 4096 + j; for (const q of L) { const m = Math.max(q[6], q[7]) + 1; for (let i = Math.floor((Math.min(q[0], q[3]) - m) / C); i <= Math.floor((Math.max(q[0], q[3]) + m) / C); i++) for (let j = Math.floor((Math.min(q[2], q[5]) - m) / C); j <= Math.floor((Math.max(q[2], q[5]) + m) / C); j++) { const k = key(i, j); if (!B.has(k)) B.set(k, []); B.get(k).push(q); } }
  const box = [1e9, 1e9, -1e9, -1e9], wide = (x, z, m) => { box[0] = Math.min(box[0], x - m); box[1] = Math.min(box[1], z - m); box[2] = Math.max(box[2], x + m); box[3] = Math.max(box[3], z + m); }; for (const q of L) { wide(q[0], q[2], 2); wide(q[3], q[5], 2); } for (const q of pools) wide(q[0] * S, q[2] * S, Math.max(q[3], q[4]) * S + 1);
  const fits = (y, l) => y - l < BURN.UNDER && l - y < BURN.OVER;
  return (x, z, y, more = 0) => {
    if (!(x > box[0] && x < box[2] && z > box[1] && z < box[3])) return false;
    for (const q of B.get(key(Math.floor(x / C), Math.floor(z / C))) || []) { const dx = q[3] - q[0], dz = q[5] - q[2], u = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[2]) * dz) / (dx * dx + dz * dz || 1))), w = q[6] + (q[7] - q[6]) * u; if (w > 0.06 && Math.hypot(x - q[0] - dx * u, z - q[2] - dz * u) < w + more && fits(y, q[1] + (q[4] - q[1]) * u)) return true; }
    for (const [X, Y, Z, rx, rz] of pools) { const a = (x - X * S) / (rx * S + more), b = (z - Z * S) / (rz * S + more); if (a * a + b * b < 1 && fits(y, Y * S)) return true; }
    return false;
  };
}
export function offIt({ place, hot, x, z, y, from, r = 0.28 }) {
  const side = place.fallen ? place.fallen(x, z) : 0, back = from ? Math.atan2(from[0] - x, from[1] - z) : null; let best = null;
  const ok = (X, Z) => { const g = place.floorAt(X, Z, y + 0.3); return g && g.kind !== 'water' && g.kind !== 'bed' && !g.slide && Math.abs(g.y - y) < 0.7 && !hot(X, Z, g.y, BURN.ROOM) && !place.blocked(X, Z, g.y, r + 0.05) && !(side && place.fallen(X, Z) === 3 - side) ? g : null; };
  for (let d = 0.3; d < BURN.FAR && !(best && d > best.k); d += 0.12) for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, k = d + (back === null ? 0 : 0.9 * (1 - Math.cos(a - back)) / 2); if (best && k >= best.k) continue; const g = ok(X, Z); if (g) best = { k, d, at: [X, g.y, Z] }; }
  return best && { at: best.at, secs: 0.4 + 0.07 * best.d, arc: 0.72 + 0.08 * best.d };
}
