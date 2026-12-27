// A ROOM THAT IS NO BOX: its outline as a string of spots [x, z]; from it what a body is stopped by (fences, plan.js) and the floor in strips no wider than the room is there. The picture of the same outline: uneven-draw.js.
// Where a door stands the outline has to run straight, along x or z (plan.js: doors face straight). Pure.
export const round = (pts) => { let A = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }); return A / 2; };   // (its area; the sign: which way round it goes)
export const inOutline = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// the walls: [{ a, b, n: into the room, l: how far along it all it begins, door }], a piece that a door stands in cut into three
export function walls(pts, doors) {
  const sg = Math.sign(round(pts)), L = []; let l = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz); if (m < 1e-6) return; const n = [-dz / m * sg, dx / m * sg], cut = []; for (const d of Object.values(doors)) { const t = ((d.at[0] - a[0]) * dx + (d.at[1] - a[1]) * dz) / m, off = Math.abs((d.at[0] - a[0]) * n[0] + (d.at[1] - a[1]) * n[1]); if (off < 0.01 && t > d.w / 2 - 0.01 && t < m - d.w / 2 + 0.01) cut.push([t - d.w / 2, t + d.w / 2, d]); }
    cut.sort((p, q) => p[0] - q[0]); let u = 0; const at = (t) => [a[0] + dx * t / m, a[1] + dz * t / m], put = (s, e, door) => { if (e - s > 1e-4) L.push({ a: at(s), b: at(e), n, l: l + s, door }); }; for (const [s, e, d] of cut) { put(u, s); put(s, e, d); u = e; } put(u, m); l += m; }); return L;
}
export const fences = (pts, doors) => walls(pts, doors).filter((w) => !w.door).map((w) => [...w.a, ...w.b, ...w.n, false, 99]);
export function strips(pts, step = 0.5, more = {}) {
  const Z = [...new Set([...pts.map((p) => p[1])])], z0 = Math.min(...Z), z1 = Math.max(...Z), n = Math.ceil((z1 - z0) / step), F = [];
  for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; let x0 = 1e9, x1 = -1e9; pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length], lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]); if (hi < a || lo > b) return; for (const z of [Math.max(lo, a), Math.min(hi, b)]) for (const x of hi - lo < 1e-9 ? [p[0], q[0]] : [p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }); F.push({ r: [x0, a, x1, b], y: 0, ...more }); }
  return F;
}
