// The street's lamps, and the light they leave on what is built (worked out once a corner, as in a room: kit/mesh.js).
import * as THREE from 'three';
const lamp = (x, y, z, color, power, o = {}) => ({ x, y, z, c: new THREE.Color(color), power, far: o.far || 8, down: o.down || 0, shine: o.shine ?? 1, size: o.size || 0.08 });
export const LAMPS = [
  lamp(5.0, 4.5, 4.1, 0xffa640, 17, { far: 17, size: 0.22 }),          // the street lamp by the taxi
  lamp(-9.5, 5.3, 4.3, 0xffa640, 15, { far: 16, size: 0.22 }),         // the next one up the road
  lamp(0.0, 2.72, 0.42, 0xff3d94, 2.2, { far: 6, size: 0.3 }),         // the neon over the door
  lamp(-1.75, 3.02, 1.0, 0xff86bc, 1.7, { down: 0.45, far: 4.5 }),     // the canopy's little lamps
  lamp(1.75, 3.02, 1.0, 0xffc3a0, 2.0, { down: 0.45, far: 4.5 }),
  lamp(4.3, 3.02, 1.0, 0xffc3a0, 1.5, { down: 0.45, far: 4.5 }),
  lamp(8.4, 2.5, 0.75, 0x7dffc0, 2.2, { far: 6, size: 0.25 }),         // the pharmacy's window
  lamp(-6.5, 6.5, 9.0, 0x6d86c8, 9, { far: 16, shine: 0 }),            // what the city throws back off the low cloud
];
export function streetLight(x, y, z, nx, ny, nz, o) {
  const under = x > -3.0 && x < 7.0 && y < 3.12 && z < 1.55 ? 1 : 0, u = ny * 0.5 + 0.5;
  let r = 0.13 + 0.07 * u, g = 0.13 + 0.085 * u, b = 0.2 + 0.14 * u;
  if (under) { r *= 0.9; g *= 0.8; b *= 0.95; }
  const low = 1 - 0.35 * Math.exp(-Math.max(0, y) / 0.22); r *= low; g *= low; b *= low;
  for (const l of LAMPS) {
    if (under && l.y > 3.4 && y < 3.0 && z < 0.9) continue;   // (the canopy shades the wall from what is high above it)
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.far * l.far) continue;
    const d = Math.sqrt(d2) || 1e-4, k = Math.max(0, ((dx * nx + dy * ny + dz * nz) / d + 0.18) / 1.18); if (k <= 0) continue;
    let a = l.power / (0.35 + d2) * k * (1 - Math.min(1, d / l.far) ** 4);
    if (l.down) a *= Math.min(1, Math.max(0, (dy / d - l.down) / 0.3)) * 0.93 + 0.07;
    r += l.c.r * a; g += l.c.g * a; b += l.c.b * a;
  }
  o[0] = r; o[1] = g; o[2] = b; return o;
}
