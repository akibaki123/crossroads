// Whatever hangs in the house (a lamp on its wire, the beads, the coats) and swings when something bangs. Every page swings its own: it comes from things all of them get (a door that shuts, a blow, a shove, somebody walking by).
// hang(mesh, { x, z, w, damp, max, near }): a mesh whose origin is where it hangs from (the house's metres); w: how fast it swings. kick(x, z, k, r): something banged there; how much is left of it r metres off.
const L = [];
export function hang(m, o) { const h = { m, w: 3.4, damp: 0.42, max: 0.16, k: 1, ax: 0, az: 0, vx: 0, vz: 0, ...o }; L.push(h); return h; }
export function push(h, dx, dz) { h.vx += dx; h.vz += dz; }
export function kick(x, z, k = 1, r = 5) { for (const h of L) { const dx = h.x - x, dz = h.z - z, d = Math.hypot(dx, dz); if (d > r) continue; const q = k * h.k * (1 - d / r) * h.w * 0.09, u = d > 0.2 ? 1 / d : 0; push(h, dx * u * q, dz * u * q); } }
export function tick(dt) {
  for (const h of L) { if (!h.ax && !h.az && !h.vx && !h.vz) continue; let left = Math.min(dt, 0.2); while (left > 0) { const s = Math.min(left, 0.02); left -= s; h.vx -= (h.ax * h.w * h.w + h.vx * h.damp * 2) * s; h.vz -= (h.az * h.w * h.w + h.vz * h.damp * 2) * s; h.ax += h.vx * s; h.az += h.vz * s; }
    const a = Math.hypot(h.ax, h.az); if (a > h.max) { h.ax *= h.max / a; h.az *= h.max / a; h.vx *= 0.7; h.vz *= 0.7; } if (a < 0.0004 && Math.hypot(h.vx, h.vz) < 0.002) h.ax = h.az = h.vx = h.vz = 0;
    if (h.set) h.set(h.ax, h.az); else if (h.m) { const y = h.m.userData.base ? h.m.userData.base.ry : 0, c = Math.cos(y), n = Math.sin(y), X = h.ax * c - h.az * n, Z = h.ax * n + h.az * c; h.m.rotation.set(-Z, y, X, 'YXZ'); } }   // (it hangs down: leaning toward +x is a turn round z)
}
