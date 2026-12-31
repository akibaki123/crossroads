// The ways through the house for whoever isn't a player: a net of spots a body fits on (plan.js push says so), the shortest way over it, smoothed; and whether
// one spot sees another. Pure: test/house-guests.mjs walks it in Node.
import { push, roomAt, wrap } from '../plan.js';
const STEP = 0.2, FAT = 0.27, NO = new Set(['klub', 'cards', 'pc', 'igre', 'prolaz']);   // (a guest never goes to the club, the PCs or the cosy room; through the hall he only passes, to the toilets)
const off = (r, x, z) => r.apart.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);   // (plan.js `apart`: where the bookcase swings)
const key = (i, j) => i * 4096 + j;
export function net(H) { if (!H.net) { const g = grow(H); while (!g.next().done); } return H.net; }
// the same in slices, so that nobody's walk stops for it: g = grow(H), g.next() until done
export function* grow(H) {
  if (H.net) return H.net; const N = new Map(), S = [], p = { x: 0, z: 0 }; let id = 0;
  for (const r of H.rooms.values()) {
    if (NO.has(r.room)) continue; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const f of r.floors) { x0 = Math.min(x0, f.r[0]); z0 = Math.min(z0, f.r[1]); x1 = Math.max(x1, f.r[2]); z1 = Math.max(z1, f.r[3]); }
    for (let i = Math.floor((x0 - 0.2) / STEP); i * STEP <= x1 + 0.2; i++) for (let j = Math.floor((z0 - 0.2) / STEP); j * STEP <= z1 + 0.2; j++) {
      const k = key(i + 2048, j + 2048); if (N.has(k)) continue; const x = i * STEP, z = j * STEP, q = roomAt(H, x, z); if (!q || NO.has(q.room) || off(q, x, z)) continue; p.x = x; p.z = z; push(H, p, FAT);
      if (Math.hypot(p.x - x, p.z - z) > 0.012) continue; N.set(k, S.length); S.push({ id: id++, i, j, x, z, room: q.id, to: [] }); if (id % 12 === 0) yield; }
  }
  for (const a of S) { if (a.id % 5 === 0) yield; for (const [di, dj, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const b = N.get(key(a.i + di + 2048, a.j + dj + 2048)); if (b != null && (d < 1.1 || fits(H, a.x, a.z, S[b].x, S[b].z))) a.to.push([b, d * STEP]); } }
  return (H.net = { N, S });
}
// can a body go straight from one spot to the other
export function fits(H, x0, z0, x1, z1, fat = FAT - 0.012) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.09)), p = { x: 0, z: 0 }; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; const r = roomAt(H, x, z); if (!r || off(r, x, z)) return false; p.x = x; p.z = z; push(H, p, fat); if (Math.hypot(p.x - x, p.z - z) > 0.015) return false; } return true; }
const nearest = (M, H, x, z) => { let b = null, bd = 1e9; for (const s of M.S) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b; };
// from one spot to another, round the people in `avoid` [{ x, z }]: [[x, z], ...] with both ends, or null. stop: how far before the end he may stop
export function way(H, x0, z0, x1, z1, avoid = []) {
  const M = net(H), A = nearest(M, H, x0, z0), B = nearest(M, H, x1, z1); if (!A || !B) return null; const cost = (s) => { let c = 0; for (const o of avoid) { const d = Math.hypot(s.x - o.x, s.z - o.z); if (d < 0.75 && Math.hypot(o.x - x0, o.z - z0) > 0.2) c += d < 0.45 ? 6 : 1.5; } return c; };
  const G = new Map([[A.id, 0]]), from = new Map(), Q = [[0, A.id]], done = new Set();
  while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [, u] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (done.has(u)) continue; done.add(u); if (u === B.id) break; const s = M.S[u], g = G.get(u); for (const [v, d] of s.to) { if (done.has(v)) continue; const q = g + d + cost(M.S[v]) * d; if (q < (G.get(v) ?? 1e9)) { G.set(v, q); from.set(v, u); Q.push([q + Math.hypot(M.S[v].x - B.x, M.S[v].z - B.z), v]); } } }
  if (A !== B && !from.has(B.id)) return null; const L = [[x1, z1]]; for (let u = B.id; u != null; u = from.get(u)) L.push([M.S[u].x, M.S[u].z]); L.push([x0, z0]); L.reverse();
  // straight where he can go straight (and not closer to anybody than the way went)
  const free = (a, b) => { if (!fits(H, a[0], a[1], b[0], b[1])) return false; const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.15); for (const o of avoid) for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (Math.hypot(x - o.x, z - o.z) < 0.6 && Math.hypot(o.x - x0, o.z - z0) > 0.6 && Math.hypot(o.x - x1, o.z - z1) > 0.6) return false; } return true; };
  const O = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 26); while (j > i + 1 && !free(L[i], L[j])) j--; O.push(L[j]); i = j; } return O.map((q) => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]).filter((q, k, a) => !k || Math.hypot(q[0] - a[k - 1][0], q[1] - a[k - 1][1]) > 0.03);
}
// does the straight line cross a wall that stands any way (plan.js fences), higher than y
export const walled = (r, x0, z0, x1, z1, y) => r.fences.some((f) => { if (f[7] < y) return false; const a = (f[2] - f[0]) * (z0 - f[1]) - (f[3] - f[1]) * (x0 - f[0]), b = (f[2] - f[0]) * (z1 - f[1]) - (f[3] - f[1]) * (x1 - f[0]), c = (x1 - x0) * (f[1] - z0) - (z1 - z0) * (f[0] - x0), d = (x1 - x0) * (f[3] - z0) - (z1 - z0) * (f[2] - x0); return a * b < 0 && c * d < 0; });
// is nothing taller than `h` over the floor between two spots (walls, machines' heads)
export function sees(H, x0, z0, x1, z1, h = 1.3) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.12)); { const a = roomAt(H, x0, z0), b = roomAt(H, x1, z1); for (const r of a === b ? [a] : [a, b]) if (r && r.fences.length && walled(r, x0, z0, x1, z1, r.y + h)) return false; } for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, r = roomAt(H, x, z); if (!r) return false; for (const s of r.solids) if (x > s[0] && x < s[2] && z > s[1] && z < s[3] && s[4] > r.y + h && s[5] < r.y + h) return false; } return true; }
// where he is s metres along his way, and which way he looks: { x, z, yaw, left }
export function along(pts, s, o = {}) {
  let x = pts[0][0], z = pts[0][1], yaw = 0, left = 0; const at = (q) => { let k = q; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz) || 1e-6; if (k <= l || i === pts.length - 1) { const u = Math.min(1, Math.max(0, k) / l); return [pts[i - 1][0] + dx * u, pts[i - 1][1] + dz * u]; } k -= l; } return pts[pts.length - 1]; };
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); o.len = L; s = Math.max(0, Math.min(L, s));
  // corners are cut: the middle of a little stretch before and after
  const w = Math.min(0.16, s, L - s), a = at(s - w), b = at(s), c = at(s + w); x = (a[0] + 2 * b[0] + c[0]) / 4; z = (a[1] + 2 * b[1] + c[1]) / 4; const f = at(Math.min(L, s + 0.3)), e = at(Math.max(0, s - 0.12)); if (Math.hypot(f[0] - e[0], f[1] - e[1]) > 0.02) yaw = Math.atan2(f[0] - e[0], f[1] - e[1]); left = L - s; o.x = x; o.z = z; o.yaw = wrap(yaw); o.left = left; return o;
}
export const lengthOf = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
