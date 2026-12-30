// SOMEBODY IS KNOCKED DOWN, as a rule (pure: test/house-moves.mjs). One small state for the house (state.falls: who went down, when, from where, which way, how hard, a number for chance);
// the page of who falls sends it once (door.act('house/fall', {...})) and every page works the same fall out of it: limp.js. Nobody can ask for one: what knocks him down is in main.js `knock`.
import { push, roomAt, floorAt, BODY } from '../plan.js';
export const FALL = {
  IN: 0.1,           // s in which the body he stood in becomes the limp one
  LIE: 1.9,          // s from the blow till he starts to get up
  UP: 1.55,          // s that takes
  SLAP: 3.3,         // how drunk (0 to 8) a player's slap takes him off his feet; a guest's, wound up for everybody to see, always does
  MISS: [3.3, 45],   // BOKSER: this drunk, with this much in his arm (SNAGA) and past the bag: he goes after his fist
  DROP: 5.2,         // m/s he comes down with after a jump: a hop is 2.75, a walking jump down the steps 4.1, a running one from the top 5.5
  PUSH: { slap: 3.1, shot: 3.6, drop: 2.2, miss: 2.6, out: 0.7 },   // m/s his chest is thrown with (an ordinary body; a heavy one less: limp.js `heft`)
  LONG: 7,           // s at most on the floor
};
const fin = (v, m = 1e5) => (Number.isFinite(+v) ? Math.max(-m, Math.min(m, +v)) : 0), r3 = (v) => Math.round(v * 1000) / 1000;
export const start = () => ({});
export const lasts = (f) => f.l + FALL.UP;
export const fallen = (S, id, t) => { const f = S[id]; return f && t < f.t + lasts(f) ? f : null; };
export function rule(S, m, id, t) {
  if (!m || !(m.k in FALL.PUSH)) return; if (fallen(S, id, t) && m.k !== 'out') return; for (const k in S) if (!fallen(S, k, t)) delete S[k]; if (Object.keys(S).length > 12) return;
  const l = Math.hypot(fin(m.dx), fin(m.dz)); S[id] = { t: r3(t), k: m.k, x: r3(fin(m.x)), y: r3(fin(m.y)), z: r3(fin(m.z)), yaw: r3(fin(m.yaw, 7)), dx: r3(l > 0.01 ? fin(m.dx) / l : 0), dz: r3(l > 0.01 ? fin(m.dz) / l : 1), s: Math.abs(fin(m.s, 1e6)) | 0, l: r3(m.k === 'out' ? Math.max(1, Math.min(FALL.LONG, fin(m.l) || FALL.LONG)) : FALL.LIE) };
}
export const gone = (S, id) => { delete S[id]; };
// a body needs its length on the floor: as near to where the blow sends him as there is room for it
export function roomFor(H, x, z, dx, dz, shut = null) {
  const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, p = { x: 0, z: 0 }; let b = [ux, uz], bs = -1;
  for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) { const c = Math.cos(a), s = Math.sin(a), ex = ux * c + uz * s, ez = -ux * s + uz * c; let k = 0; for (const d of [0.3, 0.6, 0.9, 1.2, 1.5]) { p.x = x + ex * d; p.z = z + ez * d; const X = p.x, Z = p.z; if (!roomAt(H, X, Z)) break; push(H, p, 0.18, shut); if (Math.hypot(p.x - X, p.z - Z) > 0.03) break; k++; } if (k - Math.abs(a) * 0.35 > bs) { bs = k - Math.abs(a) * 0.35; b = [ex, ez]; } if (k === 5 && a === 0) break; }
  return b;
}
// does a man fit there: a room, near his own height, no edge of a step under his feet, and nothing that pushes him away. (Asked of a thinner man too: in a gap too narrow for him the push stops with him in the thing beside the wall, and only looks at rest)
const fits = (H, x, z, from) => { if (!roomAt(H, x, z)) return false; const y = floorAt(H, x, z), e = BODY / 2; if (Math.abs(y - from.y) >= 2) return false; for (const [u, v] of [[e, 0], [-e, 0], [0, e], [0, -e]]) if (Math.abs((floorAt(H, x + u, z + v) ?? y) - y) > 0.1) return false; for (const rad of [BODY, BODY * 0.75, BODY * 0.5]) { const p = { x, z }; push(H, p, rad); if (Math.hypot(p.x - x, p.z - z) > 0.005) return false; } return true; };
// where he may stand up: over the middle of his body as it lies, with a little air round him; else the nearest spot a man fits; else where he stood
export function standAt(H, x, z, from, rad = BODY + 0.07) {
  const p = { x, z }; push(H, p, rad); push(H, p, rad); if (Math.hypot(p.x - x, p.z - z) < 0.6 && fits(H, p.x, p.z, from)) return p;
  for (let d = 0; d < 0.6; d += 0.05) for (let a = 0; a < (d ? 16 : 1); a++) { const X = x + Math.sin(a * Math.PI / 8) * d, Z = z + Math.cos(a * Math.PI / 8) * d; if (fits(H, X, Z, from)) return { x: X, z: Z }; }
  return { x: from.x, z: from.z };
}
