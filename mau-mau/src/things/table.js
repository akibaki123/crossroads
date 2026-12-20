// THE EVEN TABLE (the things round; CONTRACT.md "Things"): a thing's one place, the same for everyone, as if every seat sat at seatAngle(s, n)
// (rig.js). Each screen seats the others on its own arc (rig.js arrange), so it draws a place by where it falls between two seats: the angle is
// carried between them (the same share of the gap), the distance from the middle kept, and the middle of the table (the pile and the deck, the
// same on every screen) kept as it is, blending between 0.42 and 0.6 m out: the same warp as the hands' (index.js warpFrom). Pure.
import { layoutFor, placeItem, TABLE_R_OF, radioShapes } from '../view/shared-layout.js';

const PI = Math.PI, TAU = PI * 2;
export const CLOTH_Y = 0.742;   // (rig.js TABLE_Y + 0.002: the cloth's top)
export const tableR = (n) => TABLE_R_OF[n] || 0.74;
export const evenAngle = (s, n) => (-s * TAU) / n;
export const evenAngles = (n) => Array.from({ length: n }, (_, s) => evenAngle(s, n));
const wrap = (x) => ((x % TAU) + TAU) % TAU;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// an angle between the seats of A, carried to the same share of the same gap between the seats of B (angles go DOWN from s to s+1)
export function warpAngle(th, A, B) {
  const n = A.length;
  for (let s = 0; s < n; s++) {
    const s1 = (s + 1) % n, d = wrap(A[s] - A[s1]) || TAU, u = wrap(A[s] - th);
    if (u <= d + 1e-9) { const d2 = wrap(B[s] - B[s1]) || TAU; return B[s] - (u / d) * d2; }
  }
  return th;
}
const kOf = (r) => sm(0.42, 0.6, r);
// a point of the even table (E: its seat angles) onto a screen (V: that screen's seat angles): { x, z, dth } (dth: how much it turned)
export function toScreen(x, z, E, V, out = {}) {
  const r = Math.hypot(x, z); if (E.length < 2 || r < 1e-5) { out.x = x; out.z = z; out.dth = 0; return out; }
  const th = Math.atan2(x, z), th2 = warpAngle(th, E, V), dth = Math.atan2(Math.sin(th2 - th), Math.cos(th2 - th)) * kOf(r), a = th + dth;
  out.x = Math.sin(a) * r; out.z = Math.cos(a) * r; out.dth = dth; return out;
}
// and back: a screen's point onto the even table (the inverse of toScreen, solved: the map is monotonic round the table)
export function toEven(x, z, E, V, out = {}) {
  const r = Math.hypot(x, z); if (E.length < 2 || r < 1e-5) { out.x = x; out.z = z; out.dth = 0; return out; }
  const a = Math.atan2(x, z), k = kOf(r);
  let th = warpAngle(a, V, E); th = a + Math.atan2(Math.sin(th - a), Math.cos(th - a)) * k;   // (the inverse warp, blended: exact at k 0 and 1)
  for (let i = 0; i < 12; i++) { const f = toScreen(Math.sin(th) * r, Math.cos(th) * r, E, V), fa = Math.atan2(f.x, f.z), e = Math.atan2(Math.sin(a - fa), Math.cos(a - fa)); if (Math.abs(e) < 1e-7) break; th += e; }
  out.x = Math.sin(th) * r; out.z = Math.cos(th) * r; out.dth = Math.atan2(Math.sin(a - th), Math.cos(a - th)); return out;
}
// the other props as the physics has them (src/things/world.js): only what stands 2 cm or more (flat things, the phones, coins, chips, keys, are
// slid over): [{ x, z, r } | { x, z, hx, hz, yaw }, h]
export const PROP_H = { cc: 0.012, cl: 0.022, scen: 0.02, ash: 0.04, bowl: 0.08, chips: 0.03, keys: 0.015, spinner: 0.012, chipBlue: 0.012, chipRed: 0.014, coin: 0.006, phone: 0.012, phoneB: 0.012, phoneC: 0.012, weed: 0.045 };
const THINGLIKE = /^(shot\d|bottleA|bottleB|radio|deck)$/;
export function solidProps(n) {
  const E = evenAngles(n), L = layoutFor(n).items, out = [];
  for (const s of radioShapes(n, (k) => E[k])) { if (THINGLIKE.test(s.id)) continue; const it = L.find((i) => i.id === s.id), h = PROP_H[it ? it.kind : s.id] || 0.015; if (h >= 0.02) out.push({ ...s, h }); }
  return out;
}
const R_OF = { shot: 0.028, bottle: 0.042, radio: 0.06 };
// where each thing stands at the start: its shared-layout place on the even table, moved the least it takes to stand clear of the props and of the
// things placed before it (the layout lets a glass and the radio's spot overlap a little, as each screen nudged the radio aside): { id: [x, z] }
// (measured, 20 Dec) at three and four players the radio keeps its spot and the glass in its way moves (7.4 cm at three, 7 mm at four: from no
// seat does the radio then hide it or stand on it); at five the glass's move would put it behind the radio from its own seat, so there the radio
// moves (1.8 cm: each screen still draws it at its radioSpot while it is at home)
const RADIO_FIRST = { 3: true, 4: true };
const HOMES = new Map();
export function homes(n) {
  if (HOMES.has(n)) return HOMES.get(n);
  const E = evenAngles(n), th = (s) => E[s], out = {}, solid = solidProps(n), placed = [], TR = tableR(n);
  const clear = (x, z, r) => { for (const q of placed) if (Math.hypot(x - q[0], z - q[1]) < r + q[2] + 0.006) return false;
    for (const S of solid) { if (S.r !== undefined) { if (Math.hypot(x - S.x, z - S.z) < r + S.r + 0.006) return false; continue; }
      const dx = x - S.x, dz = z - S.z, c = Math.cos(S.yaw), sn = Math.sin(S.yaw), lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.hypot(Math.max(Math.abs(lx) - S.hx, 0), Math.max(Math.abs(lz) - S.hz, 0)) < r + 0.006) return false; }
    const rr = Math.hypot(x, z); return rr + r < TR - 0.01 && rr - r > 0.5; };
  const items = layoutFor(n).items.filter((it) => it.kind === 'shot' || it.id === 'bottleA' || it.id === 'bottleB' || it.id === 'radio').sort((a, b) => (RADIO_FIRST[n] ? (b.id === 'radio') - (a.id === 'radio') : (a.id === 'radio') - (b.id === 'radio')));
  for (const it of items) {
    const p = placeItem(it, n, th), r = R_OF[it.kind === 'shot' ? 'shot' : it.id === 'radio' ? 'radio' : 'bottle'];
    let best = [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho];
    if (!clear(best[0], best[1], r)) {
      let bd = 9; const tx = Math.cos(p.ang), tz = -Math.sin(p.ang), rx = Math.sin(p.ang), rz = Math.cos(p.ang);
      for (let du = -0.2; du <= 0.2001; du += 0.005) for (let dv = -0.12; dv <= 0.1201; dv += 0.005) { const d = Math.hypot(du, dv); if (d >= bd) continue; const x = best[0] + tx * du + rx * dv, z = best[1] + tz * du + rz * dv; if (clear(x, z, r)) { bd = d; out[it.id] = [x, z]; } }
      if (out[it.id]) best = out[it.id];
    }
    out[it.id] = best; placed.push([best[0], best[1], r]);
  }
  HOMES.set(n, out); return out;
}
// a seat's body on the even table: where his head is (aimed at), and his chest's axis (the capsule a thrown thing bounces off)
export const BODY = { out: 0.3, r: 0.19, y0: 0.62, y1: 1.18, head: 1.2 };
export function headOf(s, n) { const a = evenAngle(s, n), R = tableR(n) + BODY.out - 0.03; return [Math.sin(a) * R, BODY.head, Math.cos(a) * R]; }
export function bodyOf(s, n) { const a = evenAngle(s, n), R = tableR(n) + BODY.out; return [Math.sin(a) * R, Math.cos(a) * R]; }
