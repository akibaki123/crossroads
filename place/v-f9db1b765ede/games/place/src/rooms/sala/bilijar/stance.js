// WHERE THE CUE LIES AND WHERE HE STANDS FOR IT (pure): the cue goes over cushion, wood and the balls behind the white, never through them; the hand it lies on is flat on the cloth or flat on the wood, never on
// the edge between; he stands at the wood where both his hands get to it; and where no arm gets to, it lies on the rest (a stick with a cross on its end). Metres of the table, y over the cloth.
import { A, B, R } from './physics.js';
import { CUE } from './hand.js';
export const WOOD = { w: 0.15, top: 0.038, in: 0.05 };                // the frame round the field: how wide, how high over the cloth; how much of it is the cushion's rubber
export const STAND = 0.2, REACH = 0.9, OUT = [A + WOOD.w + STAND, B + WOOD.w + STAND];   // his middle this far off the wood; a hand gets this far from there
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), T0 = 0.0062, T1 = 0.0145;
export const cueR = (s) => T0 + (T1 - T0) * clamp(s / CUE.LONG, 0, 1);   // how thick it is, s from its tip
const outside = (x, z, m) => Math.abs(x) > A + m || Math.abs(z) > B + m;
// how high what lies at (x, z) is: the cloth, or the wood; -1 past the table
const ground = (x, z) => (outside(x, z, WOOD.w) ? -1 : outside(x, z, -0.004) ? WOOD.top : 0);
// white [x, z], yaw, sx sy of R, back (m); P the balls; gh: how high over what it lies on the hand carries the cue (its middle), at that thickness
// gives { tip, dir (towards the ball, y down), e, bridge: { x, y, z, s, on (the height of what it lies on), rest }, grip: { x, y, z, s } }
export function cueLine(w, yaw, sx, sy, back, P, gh = 0.036, at = null) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), rx = -dz, rz = dx, X = w[0] + rx * sx * R, Z = w[1] + rz * sx * R, face = R * Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy)), y0 = R + sy * R, G = (s) => ground(X - dx * s, Z - dz * s), ball = (s, m) => { for (let i = 1; i < 16; i++) { const p = P[i]; if (p && Math.hypot(p[0] - X + dx * s, p[1] - Z + dz * s) < R + m) return true; } return false; };
  // the hand's place: flat all along it, free of balls, as near to 24 cm behind the white as goes
  let s = 0.24, best = 9; for (let q = 0.13; q <= 0.4; q += 0.01) { const a = G(q - 0.045), b = G(q + 0.055), c = G(q + 0.11); if (a < 0 || a !== b || (c !== a && c >= 0) || ball(q, 0.06) || ball(q + 0.07, 0.05)) continue; const v = Math.abs(q - 0.24); if (v < best) { best = v; s = q; } }
  let on = Math.max(0, G(s), G(s + 0.08)), h = on + gh; if (best > 8) h = Math.max(h, on + gh);   // (no such place: over it all, on the wood)
  let e = Math.atan2(h - y0, s); for (let q = 0.02; q < 0.9; q += 0.02) { const g = G(q), y = Math.max(g < 0 ? -1 : g + cueR(q) + 0.004, ball(q, 0.012) ? 2 * R + cueR(q) + 0.003 : -1); if (y > 0) { let r = y - y0; const a = Math.atan2(r, q); if (a > e) e = a; } }
  let ys = y0; if (e > 0.85) { ys = Math.min(1.72 * R, y0 + (e - 0.85) * 0.2); e = 0.85; } const c = Math.cos(e), n = Math.sin(e), gap = face + CUE.REST + back, pt = (q) => ({ x: X - dx * c * (q + gap), y: ys + n * (q + gap), z: Z - dz * c * (q + gap), s: q });
  const br = pt(Math.max(0.05, s / c - gap)); br.on = on; const o = { tip: pt(0), dir: [dx * c, -n, dz * c], e, bridge: br, rest: false, gap }; o.at = pt; o.butt = pt(CUE.LONG); const g0 = 1.08 - back * 0.25;
  if (at) { // he stands there: is it near enough for his left hand; where does his right one take hold
    let g = g0, m = 9; for (let q = 0.72; q <= 1.3; q += 0.02) { const t = pt(q), l = Math.hypot(t.x - at.x, t.z - at.z), v = Math.max(0, l - 0.62) * 4 + Math.abs(q - g0) * 0.5 + (t.y < (outside(t.x, t.z, WOOD.w + 0.02) ? -0.3 : WOOD.top + 0.05) ? 0.6 : 0); if (v < m) { m = v; g = q; } } o.grip = pt(g); const l = Math.hypot(br.x - at.x, br.z - at.z); if (l > REACH) { o.rest = true; const k = Math.min(1, (REACH - 0.16) / l), hx = at.x + (br.x - at.x) * k, hz = at.z + (br.z - at.z) * k, y = ground(hx, hz) >= WOOD.top ? WOOD.top + 0.02 : 0.03; o.hold = { x: hx, y, z: hz }; } }
  return o;
}
// round the table, his middle at `OUT`: u in m along the way round -> { x, z }, and back (the nearest). Corners are cut round
const QX = OUT[0], QZ = OUT[1], CR = 0.3, E1 = 2 * (QZ - CR), E2 = 2 * (QX - CR), ARC = Math.PI / 2 * CR; export const ROUND = 2 * (E1 + E2) + 4 * ARC;
export function spot(u) { u = ((u % ROUND) + ROUND) % ROUND; const S = [[E1, 0], [E2, 1], [E1, 2], [E2, 3]]; for (const [l, k] of S) { const t = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], f = (a, b) => (k === 0 ? { x: QX + a, z: -(QZ - CR) + b } : k === 1 ? { x: QX - CR - b, z: QZ + a } : k === 2 ? { x: -QX - a, z: QZ - CR - b } : { x: -(QX - CR) + b, z: -QZ - a }); void t; if (u < l) return f(0, u); u -= l; if (u < ARC) { const w = u / CR; return f(-CR + CR * Math.cos(w), l + CR * Math.sin(w)); } u -= ARC; } return spot(0); }
const RING = Array.from({ length: 96 }, (_, i) => { const u = i / 96 * ROUND; return { u, ...spot(u) }; });
export const nearestU = (x, z) => { let b = RING[0], d = 99; for (const q of RING) { const l = (q.x - x) ** 2 + (q.z - z) ** 2; if (l < d) { d = l; b = q; } } let u = b.u, w = ROUND / 96; for (let n = 0; n < 12; n++) { w *= 0.6; for (const c of [u - w, u + w]) { const p = spot(c), l = (p.x - x) ** 2 + (p.z - z) ** 2; if (l < d) { d = l; u = c; } } } return u; };
export const away = (a, b) => { const d = ((b - a) % ROUND + ROUND) % ROUND; return d > ROUND / 2 ? d - ROUND : d; };   // from a to b, the short way round
// the best place for a shot, a little glad of where he is already (u0)
export function standFor(w, yaw, u0 = null) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), bx = w[0] - dx * 0.24, bz = w[1] - dz * 0.24, gx = w[0] - dx * 1.12, gz = w[1] - dz * 1.12; let m = 1e9, o = RING[0];
  for (const q of RING) { const px = q.x - w[0], pz = q.z - w[1], lat = px * -dz + pz * dx, beh = -(px * dx + pz * dz), db = Math.hypot(q.x - bx, q.z - bz), dg = Math.hypot(q.x - gx, q.z - gz); const v = Math.max(0, db - REACH) * 5 + Math.max(0, dg - 0.55) * 4 + Math.abs(dg - 0.32) * 0.6 + Math.max(0, 0.24 - dg) * 4 + Math.max(0, 0.13 + lat) * 2.2 + Math.max(0, -lat - 0.35) * 0.7 + Math.max(0, 0.45 - beh) * 3 + (u0 == null ? 0 : Math.min(1, Math.abs(away(u0, q.u))) * 0.12); if (v < m) { m = v; o = q; } }
  return { u: o.u, cost: m };
}
export const faceTo = (x, z, w, yaw) => wrap(Math.atan2(w[0] - Math.sin(yaw) * 0.12 - x, w[1] - Math.cos(yaw) * 0.12 - z));
