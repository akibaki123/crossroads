// THE EVEN TABLE (the things round; CONTRACT.md "Things"): a thing's one place, the same for everyone, as if every seat sat at seatAngle(s, n)
// (rig.js). Each screen seats the others on its own arc (rig.js arrange), so it draws a place by where it falls between two seats: the angle is
// carried between them (the same share of the gap), the distance from the middle kept, and the middle of the table (the pile and the deck, the
// same on every screen) kept as it is, blending between 0.42 and 0.6 m out: the same warp as the hands' (index.js warpFrom). Pure.
import { layoutFor, placeItem, TABLE_R_OF, radioShapes, phoneTurn } from '../view/shared-layout.js';
import { KINDS, kindOf } from './kinds.js';
import { JOINTS, isJoint, lieQ, TRAY_BED, JOINT_LIE, trayAt } from './roll.js';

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
// the other props as the physics has them (src/things/world.js), every one as tall as table-set.js draws it (the table-life round: the table's one-world
// rule 1, "what's drawn is what the physics holds": the phones, the chips and the keys were slid over before; now a thrown thing stops at them or
// rides over their edge). A number per kind, or one per circle of its footprint (shared-layout.js FOOT; null: that circle is a thing now):
// [{ x, z, r } | { x, z, hx, hz, yaw }, h]
export const PROP_H = { scen: { plate: 0.02, pack: 0.0145, cap: 0.0072, napkin: 0.0054 }, ash: 0.04, bowl: [0.079, 0.022], chips: [0.048, 0.003], keys: 0.0095, chipBlue: 0.0075, chipRed: 0.0091, phone: 0.0104, phoneB: 0.0104, phoneC: 0.0104, weed: 0.045, cc: [null, 0.0028] };
const THINGLIKE = /^(joint\d|shot\d|bottleA|bottleB|rakija|radio|deck|spinner|coin|cl\d)$/;
export function solidProps(n) {
  const E = evenAngles(n), L = layoutFor(n).items, out = [];
  for (const s of radioShapes(n, (k) => E[k])) {
    if (THINGLIKE.test(s.id)) continue;
    const it = L.find((i) => i.id === s.id), kind = it ? it.kind : s.id; let h = PROP_H[kind];
    if (Array.isArray(h)) h = h[s.k || 0]; else if (h && typeof h === 'object') h = h[s.pick || (it && it.pick)] ?? 0.02;
    if (h === null) continue; if (!(h > 0)) h = 0.015;
    out.push({ ...s, h, ...(PHONE_LIKE.test(s.id) || s.id === 'keys' || (s.id === 'bowl' && !s.k) ? { thing: true } : {}) });   // (the chips round: the bowl's own circle is the bowl, a thing; its second one is the chips bag beside it, a prop)
  }
  return out;
}
// (the phone round) the three phones are things now: solidProps still lists their boxes (the homes of every other thing were found clear of them,
// and stay where they were), flagged `thing`: the physics (src/things/world.js) makes them bodies of their own, not fixed props
const PHONE_LIKE = /^phone[BC]?$/;
const R_OF = (id) => KINDS[kindOf(id)].colR || KINDS[kindOf(id)].r;
// where each thing stands at the start: its shared-layout place on the even table, moved the least it takes to stand clear of the props and of the
// things placed before it (the layout lets a glass and the radio's spot overlap a little, as each screen nudged the radio aside): { id: [x, z] }
// (measured, 20 Dec) at three and four players the radio keeps its spot and the glass in its way moves (7.4 cm at three, 7 mm at four: from no
// seat does the radio then hide it or stand on it); at five the glass's move would put it behind the radio from its own seat, so there the radio
// moves (1.8 cm: each screen still draws it at its radioSpot while it is at home)
const RADIO_FIRST = { 3: true, 4: true };
// (the table-life round, 21 Dec: the table's one-world rule 2, "where a thing is comes from one place ... no screen nudges a thing on its own") the
// radio's own home, and the glass or the bottle that stands aside for it: before, each screen drew the radio up to 8 cm from where the physics had
// it (shared-layout.js radioSpot), so it hid nothing from that eye. Now one place on the even table, found by test/radio-home.mjs (a search of the
// whole cloth near today's place, the things in the way moved the least it takes): from every seat at this table size the radio's buttons and display
// are in sight and it stands in front of no click spot (rule 3), its cylinder (kinds.js colR) clear of every prop and thing. { id: [x, z] }
// (round 3, 22 Dec) all four tall things (the radio, the two beers, the rakija) by one measure, test/tall-home.mjs: at four players the radio stood in
// front of the left neighbour's cards for a third of the evening and in his hand for half of it. Now each stands where, from every seat together, it is
// least in front of anybody's face, cards, hands or forearms, hides no click spot, not the pile, not the deck, and the radio's buttons stay in sight; the
// small things in the way moved the least it takes ([x, z], a lying thing's own turn kept). check.mjs tallhome holds it
export const HOME_FIX = {
  2: { radio: [-0.3524, -0.4352], bottleA: [0.5918, -0.1258], bottleB: [-0.52, -0.3377], rakija: [0.5369, 0.31], spinner: [-0.426, 0.4352], keys: [-0.2069, -0.4538], lighter: [-0.35, 0.4907] },
  3: { radio: [0.5892, -0.0309], bottleA: [0.2705, 0.6075], bottleB: [0.1227, -0.5771], rakija: [-0.6651, 0.1414], keys: [0.214, -0.6323], cl1: [-0.3618, -0.4667], cl2: [0.5234, -0.134], cc2: [0.5294, -0.1991] },
  4: { radio: [0.3732, 0.5137], bottleA: [0.6212, -0.2766], bottleB: [0.2101, -0.6467], rakija: [-0.6075, -0.2705], spinner: [0.1576, 0.5301], keys: [-0.1562, 0.5356], cl1: [-0.5406, -0.2217], cl2: [-0.1143, -0.6006], cl3: [0.6126, 0.3177], lighter: [0.5435, -0.4025], shot0: [0.0797, 0.5702], shot2: [-0.1757, -0.5582], cc2: [0.2795, -0.6056], cc3: [0.6776, 0.2195], cl0: [-0.2384, 0.5971], cc0: [-0.1475, 0.6176] },
  5: { radio: [0.534, -0.388], bottleA: [0.6862, 0.0721], bottleB: [-0.6467, -0.2101], rakija: [0.2148, -0.661], keys: [0.6003, -0.2211], shot4: [0.5862, 0.1152], coin: [0.6276, -0.1422] },
  6: { radio: [-0.2055, -0.6325], bottleA: [0.2705, -0.6075], bottleB: [-0.6713, 0.1799], rakija: [0.4468, 0.5518], keys: [0.4779, 0.4596], lighter: [-0.6312, 0.0324], shot0: [0.0255, 0.594], shot4: [0.4864, -0.2799], coin: [-0.601, -0.0194] },
};
// (the phone round, 21 Dec; the one-world rule 3, "from every seat at every player count (2-6), no click spot ... is hidden. Measure, never assume";
// the coordinator's review of the early look: "a text that arrives where he can't see it defeats the point") where the layout's place of a phone was
// not seen whole from every seat (a beer, a glass, the radio, a neighbour's arm on the cloth, his own fan in front of it), the nearest spot that is:
// found by test/phone-home.mjs on the real meshes, clear of every prop and thing, inside the rim, off the pile and the deck. { id: [x, z, yaw] }
export const PHONE_FIX = {   // (3 to 6 found again in round 3, with the tall things at their new homes)
  2: { phone: [-0.3145, 0.3493, -0.8113], phoneB: [0.2753, 0.3932, -5.0677] },
  3: { phone: [-0.4851, 0.121, -1.608], phoneB: [0.1295, 0.4518, -6.0912], phoneC: [-0.3215, -0.3698, -3.9296] },
  4: { phone: [0.072, 0.4543, -4.4178], phoneB: [-0.2866, -0.3172, -4.4222], phoneC: [-0.4993, -0.0262, -1.7993] },
  5: { phone: [-0.099, -0.4287, -4.6724], phoneB: [-0.392, 0.1998, -2.5014], phoneC: [-0.2828, 0.3371, -2.2222] },   // (clear of where every seat's own coin lands too: test/phone-home.mjs 5 search coin)
  6: { phone: [0.0564, -0.537, -1.8205], phoneB: [-0.0314, -0.4489, 1.3], phoneC: [-0.4497, -0.0157, -0.3712] },
};
const HOMES = new Map();
export function homes(n) {
  if (HOMES.has(n)) return HOMES.get(n);
  const E = evenAngles(n), th = (s) => E[s], out = {}, solid = solidProps(n), placed = [], TR = tableR(n);
  const clear = (x, z, r) => { for (const q of placed) if (Math.hypot(x - q[0], z - q[1]) < r + q[2] + 0.006) return false;
    for (const S of solid) { if (S.r !== undefined) { if (Math.hypot(x - S.x, z - S.z) < r + S.r + 0.006) return false; continue; }
      const dx = x - S.x, dz = z - S.z, c = Math.cos(S.yaw), sn = Math.sin(S.yaw), lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.hypot(Math.max(Math.abs(lx) - S.hx, 0), Math.max(Math.abs(lz) - S.hz, 0)) < r + 0.006) return false; }
    const rr = Math.hypot(x, z); return rr + r < TR - 0.01 && rr - r > 0.5; };
  const L0 = layoutFor(n).items, items = L0.filter((it) => it.kind === 'shot' || it.id === 'bottleA' || it.id === 'bottleB' || it.id === 'radio' || it.id === 'rakija').sort((a, b) => (RADIO_FIRST[n] ? (b.id === 'radio') - (a.id === 'radio') : (a.id === 'radio') - (b.id === 'radio')));
  // (the table-life round) then the small things, after the glasses, the beers and the radio (so those keep the homes they had): every seat's coin
  // and lighter, the spinner, the table's coin, and the weed tray's lighter: it lay on the tray's papers (shared-layout.js CLICK.lighter); the tray
  // stands in the physics as a box 4.5 cm tall, so the lighter starts on the cloth just off the tray, the nearest clear spot
  for (const it of L0) if (it.kind === 'cc' || it.kind === 'cl' || it.id === 'spinner' || it.id === 'coin') items.push(it);
  { const w = L0.find((i) => i.id === 'weed'); if (w) items.push({ ...w, id: 'lighter', kind: 'lighter', tray: [0.02, 0.066] }); }
  for (const it of items) {
    const p0 = placeItem(it, n, th), p = it.tray ? { ...p0, ang: p0.ang - it.tray[0] / (p0.rho + it.tray[1]), rho: p0.rho + it.tray[1] } : p0, r = R_OF(it.id);
    let best = [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho];
    if (!clear(best[0], best[1], r)) {
      let bd = 9; const tx = Math.cos(p.ang), tz = -Math.sin(p.ang), rx = Math.sin(p.ang), rz = Math.cos(p.ang);
      const DU = it.tray ? 0.35 : 0.2;   // (the tray's lighter: the tray fills the ring's whole depth, so the clear cloth is past its end)
      // (the tray's lighter: of the clear spots past either end of the tray, the one farthest from every seat, so no player's own fan covers it;
      // measured with test/fan-props.mjs: the nearest one lay under his cards at three and four players)
      const away = (x, z) => { const a = Math.atan2(x, z); let m = 9; for (const t of E) m = Math.min(m, Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t)))); return m; };
      let bs = -9;
      for (let du = -DU; du <= DU + 1e-4; du += 0.005) for (let dv = -0.12; dv <= 0.1201; dv += 0.005) { const d = Math.hypot(du, dv); const x = best[0] + tx * du + rx * dv, z = best[1] + tz * du + rz * dv;
        if (it.tray) continue;
        if (d >= bd) continue; if (clear(x, z, r)) { bd = d; out[it.id] = [x, z]; } }
      if (it.tray) for (let a = 0; a < 360; a += 1) for (let rho = 0.55; rho <= TR - 0.05; rho += 0.01) { const x = Math.sin(a * PI / 180) * rho, z = Math.cos(a * PI / 180) * rho, d = Math.hypot(x - best[0], z - best[1]); if (d > 1.5 || !clear(x, z, r)) continue; const sc = Math.min(away(x, z), 0.6) - d * 0.3; if (sc > bs) { bs = sc; out[it.id] = [x, z]; } }
      if (out[it.id]) best = out[it.id];
    }
    out[it.id] = kindOf(it.id) === 'lighter' ? [best[0], best[1], p.ang + PI / 2 + (it.yaw || 0)] : best; placed.push([best[0], best[1], r]);   // (a lighter lies along the rim, turned as its layout says: its yaw, about the vertical)
  }
  // (the phone round) the phones lie where the layout has always put them (they were the props every other home stood clear of): [x, z, yaw], their
  // yaw the turn table-set.js drew them with (shared-layout.js phoneTurn)
  for (const it of L0) if (PHONE_LIKE.test(it.id)) { const p = placeItem(it, n, th); out[it.id] = [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho, p.ang + phoneTurn(it, n)]; }
  for (const [id, h] of Object.entries(PHONE_FIX[n] || {})) out[id] = h.slice();
  // (the play round) the keys lie where the layout has always drawn them, turned as table-set.js turned them
  { const it = L0.find((i) => i.id === 'keys'); if (it) { const p = placeItem(it, n, th); out.keys = [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho, p.ang + 0.5]; } }
  // (the chips round) the bowl stands where the seed bowl stood (its first footprint circle: every other home was found clear of it)
  { const b = solid.find((q) => q.id === 'bowl' && q.thing); if (b) out.bowl = [+b.x.toFixed(4), +b.z.toFixed(4)]; }
  // (the joint round) the joints lie side by side on the weed tray's bed (h[2] their turn, h[3] how high): the first where the old one lay
  { const w = L0.find((i) => i.id === 'weed'); if (w) JOINTS.forEach((id, k) => { const p = placeItem(w, n, th), c = Math.cos(p.ang), s = Math.sin(p.ang), du = JOINT_LIE.u, dv = JOINT_LIE.v[k]; out[id] = [s * p.rho + c * du + s * dv, c * p.rho - s * du + c * dv, p.ang + (w.yaw || 0) - 0.1, TRAY_BED]; }); }
  for (const [id, h] of Object.entries(HOME_FIX[n] || {})) if (out[id]) out[id] = h.concat(out[id].slice(h.length));
  HOMES.set(n, out); return out;
}
// the pose of a thing lying at home, or put down at [x, y, z] (its foot's height): upright; a joint on its side (roll.js lieQ)
export const downQ = (id, x, z) => (isJoint(id) ? lieQ(x, z) : [0, 0, 0, 1]);
export const downY = (id) => (isJoint(id) ? KINDS.joint.r : KINDS[kindOf(id)].h / 2);
export function homePose(id, n) { const h = homes(n)[id] || [0, 0], a = h[2] || 0; if (isJoint(id)) return [h[0], CLOTH_Y + (h[3] || 0) + KINDS.joint.r, h[1], ...lieQ(h[0], h[1], a - Math.atan2(h[0], h[1]))]; return [h[0], CLOTH_Y + KINDS[kindOf(id)].h / 2, h[1], 0, Math.sin(a / 2), 0, Math.cos(a / 2)]; }
// a seat's body on the even table: where his head is (aimed at), and his chest's axis (the capsule a thrown thing bounces off)
export const BODY = { out: 0.3, r: 0.19, y0: 0.62, y1: 1.18, head: 1.2 };
export function headOf(s, n) { const a = evenAngle(s, n), R = tableR(n) + BODY.out - 0.03; return [Math.sin(a) * R, BODY.head, Math.cos(a) * R]; }
export function bodyOf(s, n) { const a = evenAngle(s, n), R = tableR(n) + BODY.out; return [Math.sin(a) * R, Math.cos(a) * R]; }
// (the joint round) which side of his cards the tray stands in use, 1 his right, -1 his left: not where the deck or his neighbour's laid cards are, not
// behind or under a tall thing at its home (with 6 at the table the radio stands just right of seat 0 and hid it all). The same on every screen
export function sideFor(seat, n, snap) {
  if (n < 2) return 1; const H = homes(n), gap = TAU / n;
  const bad = (q) => { const nb = (seat - q + n) % n, [da, r] = trayAt(gap, q), a = evenAngle(seat, n) + da, x = Math.sin(a) * r, z = Math.cos(a) * r; let k = n > 2 && snap && (snap.dealer === nb || (snap.seats && snap.seats[nb] && snap.seats[nb].down > 0)) ? 3 : 0;
    for (const [id, w] of [['radio', 2], ['bottleA', 1], ['bottleB', 1], ['rakija', 1]]) { const h = H[id]; if (h) k += w * Math.max(0, 1 - Math.max(0, Math.hypot(h[0] - x, h[1] - z) - 0.12) / 0.12); } return k; };
  return bad(-1) < bad(1) - 0.3 ? -1 : 1;
}
