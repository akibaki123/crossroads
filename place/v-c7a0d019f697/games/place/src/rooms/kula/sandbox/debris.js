// THE GRAINS OF A CLOUD (world.js `cloud`), only for the eye: grain i of a ring, a disc or a burst, `secs` after it began, round its body `host` ({ x, y, z, r }). The same numbers in, the same picture out, so nothing about them is ever sent.
// ring: thrown up where it was hit, it runs apart round the body and lies down into a ring, for good. disc: what a black hole pulls apart, round it and slowly in. burst: out to all sides and gone in 14 s.
const hash = (s, i, k) => { let h = (s ^ Math.imul(i + 1, 374761393) ^ Math.imul(k + 1, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function grain(c, host, i, secs, o = {}) {
  const u = hash(c.s, i, 0), a = hash(c.s, i, 1) * Math.PI * 2, q = hash(c.s, i, 2) * 2 - 1; o.hot = Math.exp(-secs / (c.k === 'disc' ? 40 : 5)); o.size = 0.5 + hash(c.s, i, 3);
  if (c.k === 'burst') { const s = Math.sqrt(1 - q * q), far = c.a * Math.cbrt(u) + c.w * (0.25 + 0.75 * u) * (1 - Math.exp(-secs / 3)) * 1.6; o.x = host.x + Math.cos(a) * s * far; o.y = host.y + q * far; o.z = host.z + Math.sin(a) * s * far; o.alpha = Math.max(0, 1 - secs / 14); return o; }
  // the plane: n where it was hit, e across it, up what it turns round
  const nx = c.nx, ny = c.ny, nz = c.nz, ex = c.uy * nz - c.uz * ny, ey = c.uz * nx - c.ux * nz, ez = c.ux * ny - c.uy * nx, up = 1 - Math.exp(-secs / 1.6), flat = Math.exp(-secs / 5), R = c.a + c.w * u, f = c.k === 'disc' ? 1 - 0.35 * ((secs / 30 + hash(c.s, i, 4)) % 1) : 1;
  const r = (host.r + (R - host.r) * up + c.w * 0.9 * u * up * Math.exp(-secs / 2.5)) * f, w = 1.7 * Math.pow(c.a / (R * f), 1.5), g = secs * w + (a - Math.PI) * (0.06 + 0.94 * (1 - Math.exp(-secs / 6))), y = r * q * (0.012 + 0.45 * flat * up), C = Math.cos(g) * r, S = Math.sin(g) * r;
  o.x = host.x + nx * C + ex * S + c.ux * y; o.y = host.y + ny * C + ey * S + c.uy * y; o.z = host.z + nz * C + ez * S + c.uz * y; o.alpha = 1; return o;
}
