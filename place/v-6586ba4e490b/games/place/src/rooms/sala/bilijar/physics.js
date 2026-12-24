// BILLIARDS AS NUMBERS (pure): sixteen balls on a cloth, sliding, rolling, spinning, off each other, off the cushions, into six pockets. Small steps of one size and nothing but + - * / and the root,
// so the same shot runs the same on every page: only the shot goes over the line. The table's own metres: its middle 0 0, x across, z along, y up from the cloth.
export const R = 0.0286, A = 0.56, B = 1.12, DT = 1 / 600;            // a ball's radius; half the field, from cushion to cushion; a step (s)
export const MU = { slide: 0.2, roll: 0.0115, spin: 11, ball: 0.055, rail: 0.17 }, E_BALL = 0.95, G = 9.81, VMAX = 8.2, TIP = 0.5;   // TIP: how far off the middle the cue may meet the ball (of R)
const S2 = Math.SQRT1_2;
// the pockets: where a ball's middle has to be to fall (x, z, within r). Mouths: corner 118 mm, side 132 mm: a little kinder than a club's
export const POCKETS = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, z]) => (z ? { x: x * (A + 0.026), z: z * (B + 0.026), r: 0.057, side: false } : { x: x * (A + 0.05), z: 0, r: 0.052, side: true }));
const MC = 0.118 * S2, MS = 0.066, JAW = 0.075;                      // from the corner to where a cushion ends; half a side mouth; how long a jaw is
export const MOUTH = { corner: MC, side: MS };
// the cushions and the jaws: [x0, z0, x1, z1, nx, nz] (n: into the field)
export const RAILS = (() => { const L = [], add = (x0, z0, x1, z1, ix, iz) => { let nx = z1 - z0, nz = x0 - x1; const l = Math.sqrt(nx * nx + nz * nz); nx /= l; nz /= l; if (nx * (ix - x0) + nz * (iz - z0) < 0) { nx = -nx; nz = -nz; } L.push([x0, z0, x1, z1, nx, nz]); };
  for (const s of [-1, 1]) { add(-A + MC, s * B, A - MC, s * B, 0, 0); for (const t of [-1, 1]) { add(s * A, t * MS, s * A, t * (B - MC), 0, t * B / 2);
    add(s * A, t * MS, s * (A + JAW * 0.97), t * (MS - JAW * 0.24), s * A, 0);                                                                  // a side pocket's jaw
    const c = 0.79, d = 0.613; add(s * A, t * (B - MC), s * (A + JAW * c * 0.8), t * (B - MC + JAW * d * 1.28), s * (A - 0.05), t * (B + 0.05)); add(s * (A - MC), t * B, s * (A - MC + JAW * d * 1.28), t * (B + JAW * c * 0.8), s * (A + 0.05), t * (B - 0.05)); } }
  return L; })();
export const SPOT = { cue: [0, -B / 2], foot: [0, B / 2] };
// the rack: a triangle with its point on the foot spot, the 8 in its middle, one of each kind at its corners; a hair of air between them (from the seed), so no two breaks are the same
export function rack(seed = 1) { let s = (seed * 7919 + 13) % 2147483647; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, mix = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, so = mix([1, 2, 3, 4, 5, 6, 7]), st = mix([9, 10, 11, 12, 13, 14, 15]), left = rnd() < 0.5, N = []; N[4] = 8; N[10] = left ? so.pop() : st.pop(); N[14] = left ? st.pop() : so.pop(); const rest = mix([...so, ...st]); for (let i = 0; i < 15; i++) if (N[i] == null) N[i] = rest.pop();
  const P = Array.from({ length: 16 }, () => null); P[0] = [...SPOT.cue]; let k = 0; const d = 2 * R + 0.0002; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) P[N[k++]] = [(i - r / 2) * d + (rnd() - 0.5) * 0.0002, SPOT.foot[1] + r * d * 0.8661 + (rnd() - 0.5) * 0.0002]; return P; }
const round = (v) => Math.round(v * 1e5) / 1e5;

export class Table {
  // P: [x, z] or null (down) for each of the sixteen, 0 is the white
  constructor(P) { this.b = P.map((p) => (p ? { x: p[0], z: p[1], vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, on: true, go: false } : { x: 0, z: 0, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, on: false, go: false })); this.t = 0; this.first = 0; this.pots = []; this.rails = 0; this.ev = []; this.moving = false; }
  // the cue meets the white: (dx, dz) which way, v how fast it leaves, sx to its right and sy up from its middle (of R)
  shoot(dx, dz, v, sx = 0, sy = 0) { const q = this.b[0]; v = Math.min(VMAX, v); q.vx = dx * v; q.vz = dz * v; const k = 2.5 * v / R; q.wx = dz * k * sy; q.wz = -dx * k * sy; q.wy = k * sx * 0.7; q.go = true; this.moving = true; this.ev.push([0, 'cue', v, q.x, q.z]); return this; }
  step() {
    const L = this.b, h = DT, g = G; this.t += h; let any = false;
    for (let i = 0; i < 16; i++) { const b = L[i]; if (!b.go || !b.on) continue;
      const ux = b.vx + R * b.wz, uz = b.vz - R * b.wx, u = Math.sqrt(ux * ux + uz * uz), lim = 3.5 * MU.slide * g * h;
      if (u > lim) { const f = MU.slide * g * h / u, ax = -ux * f, az = -uz * f, k = 2.5 / R; b.vx += ax; b.vz += az; b.wx -= az * k; b.wz += ax * k; }
      else { b.vx -= ux * 2 / 7; b.vz -= uz * 2 / 7; const v = Math.sqrt(b.vx * b.vx + b.vz * b.vz), d = MU.roll * g * h; if (v <= d) b.vx = b.vz = 0; else { const k = (v - d) / v; b.vx *= k; b.vz *= k; } b.wx = b.vz / R; b.wz = -b.vx / R; }
      const s = MU.spin * h; b.wy = b.wy > s ? b.wy - s : b.wy < -s ? b.wy + s : 0; b.x += b.vx * h; b.z += b.vz * h;
      if (b.vx === 0 && b.vz === 0 && b.wx === 0 && b.wz === 0) { if (b.wy === 0 || Math.abs(b.wy) < 4) { b.go = false; b.wy = 0; continue; } } any = true; }
    this.moving = any; if (!any) return false;
    // one ball on another: gone back to the very moment they touched, the blow, and on from there. A few rounds, for a blow that goes through a whole rack
    for (let n = 0; n < 10; n++) { let hit = false; for (let i = 0; i < 15; i++) { const p = L[i]; if (!p.on) continue; for (let j = i + 1; j < 16; j++) { const q = L[j]; if (!q.on || (!p.go && !q.go)) continue; const dx = q.x - p.x; if (dx > 0.0573 || dx < -0.0573) continue; const dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R) continue; const rx = q.vx - p.vx, rz = q.vz - p.vz, vn = dx * rx + dz * rz; if (vn < 0) { this.blow(p, q, i, j, rx, rz); hit = true; } else if (d2 < 4 * R * R - 1e-9) { const d = Math.sqrt(d2) || 1e-6, k = (2 * R - d) / d / 2; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; } } } if (!hit) break; }
    for (let i = 0; i < 16; i++) { const b = L[i]; if (!b.go || !b.on) continue; const ax = Math.abs(b.x), az = Math.abs(b.z); if (ax < A - R - 0.001 && az < B - R - 0.001) continue;
      for (let k = 0; k < 6; k++) { const q = POCKETS[k], dx = b.x - q.x, dz = b.z - q.z; if (dx * dx + dz * dz < q.r * q.r) { this.down(b, i, k); break; } } if (!b.on) continue;
      this.cushion(b); if (Math.abs(b.x) > A + 0.09 || Math.abs(b.z) > B + 0.09) { let k = 0, m = 9; for (let j = 0; j < 6; j++) { const d = (b.x - POCKETS[j].x) ** 2 + (b.z - POCKETS[j].z) ** 2; if (d < m) { m = d; k = j; } } this.down(b, i, k); } }
    return true;
  }
  down(b, i, k) { const v = Math.sqrt(b.vx * b.vx + b.vz * b.vz); this.pots.push(i); this.ev.push([this.t, 'pot', v, b.x, b.z, i, k]); b.on = false; b.go = false; b.pk = k; b.pt = this.t; b.pv = [b.vx, b.vz]; }
  blow(p, q, i, j, rx, rz) {
    let dx = q.x - p.x, dz = q.z - p.z; const a = rx * rx + rz * rz, bb = dx * rx + dz * rz, c = dx * dx + dz * dz - 4 * R * R; let back = 0; if (a > 1e-12) { const D = bb * bb - a * c; if (D > 0) back = Math.min(DT, Math.max(0, (-bb + Math.sqrt(D)) / a)); if (back >= DT) back = 0; }   // (r(t - back): |d - r back| = 2R)
    p.x -= p.vx * back; p.z -= p.vz * back; q.x -= q.vx * back; q.z -= q.vz * back; dx = q.x - p.x; dz = q.z - p.z; const d = Math.sqrt(dx * dx + dz * dz) || 1e-6, nx = dx / d, nz = dz / d, vn = -(rx * nx + rz * nz); if (vn > 0) {
      const Jn = (1 + E_BALL) * vn / 2, wx = p.wx + q.wx, wy = p.wy + q.wy, wz = p.wz + q.wz;   // the surfaces rub: throw, and spin that goes over
      const cx = -rx + R * (wy * nz), cy = R * (wz * nx - wx * nz), cz = -rz + R * (-wy * nx), cn = cx * nx + cz * nz, ux = cx - cn * nx, uy = cy, uz = cz - cn * nz, u = Math.sqrt(ux * ux + uy * uy + uz * uz); let Jx = 0, Jy = 0, Jz = 0; if (u > 1e-6) { const Jt = Math.min(MU.ball * Jn, u / 7); Jx = -ux / u * Jt; Jy = -uy / u * Jt; Jz = -uz / u * Jt; }
      p.vx += -Jn * nx + Jx; p.vz += -Jn * nz + Jz; q.vx += Jn * nx - Jx; q.vz += Jn * nz - Jz; const k = 2.5 / R, ox = -nz * Jy, oy = nz * Jx - nx * Jz, oz = nx * Jy; p.wx += k * ox; p.wy += k * oy; p.wz += k * oz; q.wx += k * ox; q.wy += k * oy; q.wz += k * oz; p.go = q.go = true;
      if (i === 0 && !this.first) this.first = j; if (vn > 0.02) this.ev.push([this.t, 'ball', vn, p.x, p.z]); }
    p.x += p.vx * back; p.z += p.vz * back; q.x += q.vx * back; q.z += q.vz * back;
  }
  cushion(b) {
    for (const s of RAILS) { const ex = s[2] - s[0], ez = s[3] - s[1], l2 = ex * ex + ez * ez, u = Math.min(1, Math.max(0, ((b.x - s[0]) * ex + (b.z - s[1]) * ez) / l2)), px = s[0] + ex * u, pz = s[1] + ez * u; let nx = b.x - px, nz = b.z - pz, d = Math.sqrt(nx * nx + nz * nz); const side = (b.x - s[0]) * s[4] + (b.z - s[1]) * s[5]; if (side < 0 && u > 0 && u < 1 && side > -0.03) { nx = s[4]; nz = s[5]; d = side; } else { if (d >= R || d < 1e-9) continue; nx /= d; nz /= d; } if (d >= R) continue;
      const vn = b.vx * nx + b.vz * nz; b.x += nx * (R - d); b.z += nz * (R - d); if (vn >= 0) continue; const V = -vn, e = Math.max(0.55, 0.84 - 0.04 * V), tx = -nz, tz = nx, vt = b.vx * tx + b.vz * tz, slip = vt + R * b.wy, J = Math.min(MU.rail * (1 + e) * V, Math.abs(slip) * 2 / 7), js = slip > 0 ? -J : J;   // (the ball's side against the rubber: vt + (w x r).t with r = -R n)
      b.vx = nx * V * e + tx * (vt + js); b.vz = nz * V * e + tz * (vt + js); b.wy += 2.5 / R * js; const wn = b.wx * tx + b.wz * tz; b.wx -= tx * wn * 0.65; b.wz -= tz * wn * 0.65; this.rails++; if (V > 0.05) this.ev.push([this.t, 'rail', V, b.x, b.z]); }
  }
  run(max = 40) { while (this.moving && this.t < max) this.step(); return this; }
  // how it stands: two numbers a ball, null for one that is down
  at() { return this.b.map((b) => (b.on ? [round(b.x), round(b.z)] : null)); }
}
// a whole shot at once: { at, first, pots, sec }
export function play(P, m) { const T = new Table(P).shoot(m.d[0], m.d[1], m.v, m.s[0], m.s[1]).run(); return { at: T.at(), first: T.first, pots: T.pots.slice(), sec: Math.round(T.t * 100) / 100, T }; }
// where the white first touches another ball, going (dx, dz) from (x, z): { d how far it goes, i which ball (0 none: a cushion), x, z the white then }
export function reach(P, x, z, dx, dz) { let best = 9, i = 0; for (let k = 1; k < 16; k++) { const p = P[k]; if (!p) continue; const ax = p[0] - x, az = p[1] - z, u = ax * dx + az * dz; if (u <= 0) continue; const h2 = ax * ax + az * az - u * u, q = 4 * R * R - h2; if (q <= 0) continue; const d = u - Math.sqrt(q); if (d < best && d > -0.01) { best = d; i = k; } } const X = dx > 0 ? (A - R - x) / dx : dx < 0 ? (-A + R - x) / dx : 9, Z = dz > 0 ? (B - R - z) / dz : dz < 0 ? (-B + R - z) / dz : 9, w = Math.max(0, Math.min(X, Z)); if (w < best) { best = w; i = 0; } return { d: best, i, x: x + dx * best, z: z + dz * best }; }
// may the white stand here
export const free = (P, x, z) => { if (Math.abs(x) > A - R || Math.abs(z) > B - R) return false; for (let k = 1; k < 16; k++) { const p = P[k]; if (p && (p[0] - x) ** 2 + (p[1] - z) ** 2 < 4 * R * R + 1e-6) return false; } return true; };
