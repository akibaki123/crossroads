// The skeleton, as pure math (three.js vectors and matrices only: no WebGL, no DOM), so Node runs the
// very code the picture runs (test/rig-check.mjs). DIRECTION.md section 3 is the law here:
// - seated: hips on the chair, a spine of two parts (pelvis/belly, chest) that lean, bend and twist, a
//   neck and a big head;
// - arms: shoulder, elbow and wrist solved from where the hand must be (two-bone reach). The elbow is
//   picked on its circle by scoring: it goes down and outward, never up through the shoulder line
//   (unless the move raises the arm), never inward or through the chest, belly, head or table;
// - the hand continues the forearm: the wrist bends at most MAX_WRIST, and rolls only as far as a
//   forearm can (within 100 degrees of thumb-up), never backwards;
// - the arm never stretches past STRETCH; a target out of reach is reached by leaning (planReach).
//
// Frames. World: y up, the table top is y = TABLE_Y, its centre x = z = 0. A body's own frame: +z
// forward (to the table centre), +y up, +x is HIS LEFT. side = +1 is the left arm (it holds the fan),
// side = -1 the right arm. A hand's frame: Z = the hand's direction (wrist to knuckles), Y = the back of
// the hand, X = Y x Z; the thumb is on -side * X.

import * as THREE from 'three';
import { skinDepth } from './skin-map.js';

export const TABLE_Y = 0.74, SEAT_Y = 0.45, CLOTH_DROP = 0.13;
// the top of the cloth (table.js lays it 2 mm over the table top): every card lies on it, never in it
export const CLOTH_TOP = TABLE_Y + 0.0025;
// the table's radius grows a little with the number at it, so six sit apart (the director: 'about 1.5
// across is fine if 6 need it'); setTableFor(n) is called before anyone sits down
export const TABLE_SIZES = { 2: 0.68, 3: 0.74, 4: 0.74, 5: 0.75, 6: 0.76 }; // 20% bigger across (the owner, 17 Dec); two players sit a little closer
export let TABLE_R = 0.74;
export function setTableFor(n) { TABLE_R = TABLE_SIZES[n] || 0.74; }
export const CARD_W = 0.125, CARD_H = 0.175, CARD_T = 0.0007; // chunky toy cards (the director, 17 Dec)
export const DECK = { x: 0.45, z: 0 }; // CONTRACT.md says 0.26; the picture sets it out a little so the big cards on the pile never cover it
export const MAX_WRIST = 36 * Math.PI / 180;
export const STRETCH = 1.0; // a limb never stretches (the body leans, or the card is tossed the last bit)
export const CHAIR_BACK_Z = -0.215; // the chair's backrest (its front face), in the seat frame
const PI = Math.PI;

const V = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const _q = new Q(), _e = new THREE.Euler(), _m = new M4(), _m2 = new M4(), _v = new V(), _v2 = new V(), _v3 = new V(), _v4 = new V();
const UP = new V(0, 1, 0);

// ------------------------------------------------------------------------------------------------
// a body's numbers (metres), from its cast entry
// k: the whole person a little bigger (the far ones across the table are drawn up to 1.18x, so they read)
export function makeBuild(c, k = 1) {
  const h = (c.h || 1) * k, a = (c.arm || 1) * k, shW = (c.shW || 0.2) * k, belly = (c.belly || 0.13) * k, headR = (c.headR || 0.16) * k, hs = c.head || [1, 1, 1];
  const B = {
    id: c.id, shW, belly, headR, hs,
    hipY: SEAT_Y + 0.08,
    l1: 0.19 * h, l2: 0.235 * h, neck: (0.075 + (c.neck ?? 0.05) * 0.6) * k, k,
    upper: 0.31 * a, fore: 0.29 * a, grip: 0.064, handLen: 0.11,
    armR: (c.armR || 0.045) * k,
    chestD: (c.chestD || 0.12) * k,
  };
  // the hand: in proportion to the head and the arm (a goofy hand may be a bit big, never bigger than the
  // head: it is about 0.17 long at scale 1), and the forearm tapers to a wrist that fits it
  B.handScale = Math.min(1.08, Math.max(0.84, 0.9 * (0.5 * (headR / k) / 0.16 + 0.5 * (B.armR / k) / 0.045))) * k;
  B.armR1 = Math.min(B.armR * 0.66, 0.0265 * B.handScale);
  B.grip *= B.handScale; B.handLen = 0.13 * B.handScale;
  // the belly: an ellipsoid in the pelvis frame. Its front is `belly` ahead of the hip joint.
  const rbz = 0.075 + 0.5 * belly;
  B.bellyC = new V(0, 0.1 + belly * 0.2, belly - rbz);
  B.bellyR = new V((shW * 0.78 + belly * 0.25) * (c.waist || 1), 0.14 + belly * 0.2, rbz);
  // the chest: an ellipsoid in the chest frame
  B.chestC = new V(0, B.l2 * 0.4, -0.01);
  B.chestR = new V(shW * 0.95, B.l2 * 0.6, B.chestD);
  B.shY = B.l2 - 0.04; B.shZ = -0.012;
  B.neckBase = new V(0, B.l2 * 0.92, -0.015);
  // the head: an ellipsoid in the head frame (the head bone sits on top of the neck)
  B.headR3 = new V(headR * hs[0], headR * hs[1], headR * hs[2]);
  B.headC = new V(0, headR * hs[1] * 0.8, 0.016);
  B.seatR = TABLE_R + belly + 0.075;
  B.reach = B.upper + B.fore;
  B.leanRest = 0.17;
  B.chairW = Math.max(1, (B.bellyR.x + 0.03) / 0.22);
  B.hipR = (c.hipW || 0) * k; B.bust = c.bust || 0; B.pecs = c.pecs || 0; B.soft = c.soft || 0; B.seatLeg = c.seatLeg || 0; B.legX = c.legX || 0; if (c.stoop) B.stoop = c.stoop; if (c.handR) { B.handScale = Math.min(1.08, Math.max(0.84, 0.9 * (0.5 * (headR / k) / 0.16 + 0.5 * c.handR / 0.045))) * k; B.armR1 = 0.0265 * B.handScale; B.grip = 0.064 * B.handScale; B.handLen = 0.13 * B.handScale; }   // (more-bodies.js; none of the twelve has any of it)
  return B;
}

// ------------------------------------------------------------------------------------------------
// the seat: where a body sits and which way it faces (to the table centre). Play runs clockwise seen
// from above: seat i of n is at angle a = -i * 2pi / n (CONTRACT.md), so seat + 1 is on your left.
export const seatAngle = (i, n) => (-i * 2 * PI) / n;
// ...but each screen draws the OTHER players spread evenly over an arc opposite its own seat (as card
// games do), in their order (seat + 1 on your left, clockwise from above), so nobody sits right beside
// the camera. Only the picture: the engine's seats never change.
// your camera (the same at every table size): close and low, the pile a third of the way up the frame
export const CAM = { up: +(globalThis.MM_CAM_UP || 1.3), back: +(globalThis.MM_CAM_BACK || 1.25), fov: +(globalThis.MM_CAM_FOV || 66), pileAt: +(globalThis.MM_CAM_PILE || 0.36) };
CAM.down = Math.atan2(CAM.up - TABLE_Y, CAM.back) - (0.5 - CAM.pileAt) * CAM.fov * PI / 180;
export const LAYOUT = { stage: +(globalThis.MM_STAGE ?? 0.24), camBack: CAM.back };
// the others sit round the table (the owner: 'people should be sitting around a fucking table'): the
// director's angles from straight across, symmetric, seat + 1 on your left, only a slight squeeze
// toward the far side so the side neighbours stay in frame
// (the director's 105 / 112 for the outermost at 5 and 6 put those heads half out of the frame with any
// camera that keeps a pile card 100 px wide: measured, so they sit at 96 / 95; 40 between at six keeps
// every body clear of its neighbour on screen)
export const ARC_DEG = globalThis.MM_ARC_DEG || { 1: [0], 2: [62, -62], 3: [86, 0, -86], 4: [92, 31, -31, -92], 5: [92, 39, 0, -39, -92] };
export function arcOffsets(m) { return (ARC_DEG[m] || ARC_DEG[5]).map((d) => d * PI / 180); }
export function arrange(n, you, seatRs) {
  const out = [], va = seatAngle(you, n), offs = arcOffsets(n - 1);
  for (let k = 1; k < n; k++) out[(you + k) % n] = va - PI + offs[k - 1];
  return out;
}
export function viewAngle(seat, n, you) {
  if (you == null || you < 0 || seat === you) return seatAngle(seat, n);
  const va = seatAngle(you, n), k = ((seat - you) % n + n) % n;
  return va - PI + arcOffsets(n - 1)[k - 1];
}
// a body faces the table centre, turned a little toward your camera (stage blocking: the near ones
// would otherwise show you their ear)

export function seatMatrix(i, n, R, out = new M4(), you = -1, angle = null) {
  const a = angle ?? viewAngle(i, n, you), px = Math.sin(a) * R, pz = Math.cos(a) * R;
  let yaw = a + PI;
  if (you >= 0 && i !== you) {
    const va = seatAngle(you, n), cx = Math.sin(va) * LAYOUT.camBack - px, cz = Math.cos(va) * LAYOUT.camBack - pz, cl = Math.hypot(cx, cz);
    const rel = Math.abs(((a - (va - PI)) % (2 * PI) + 3 * PI) % (2 * PI) - PI); // 0 across .. PI beside you
    // turned from facing the centre toward your camera: about 35 degrees for the ones at the sides
    const yc = Math.atan2(-px, -pz), ycam = Math.atan2(cx, cz);
    let dy = ycam - yc; dy = ((dy + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
    const turn = (8 + 27 * Math.min(1, Math.max(0, (rel - 0.6) / 0.8))) * PI / 180;
    yaw = yc + Math.sign(dy) * Math.min(Math.abs(dy), turn);
  }
  _q.setFromAxisAngle(UP, yaw);
  return out.compose(_v.set(px, 0, pz), _q, _v2.set(1, 1, 1));
}

// a pose: what the body does this frame (all radians / metres; the actor springs them)
export function newPose() {
  return {
    x: 0, z: 0, bounce: 0, tilt: 0, rise: 0, // slide on the chair, bounce, chair rocked back on its back legs, half standing up
    lean: 0, side: 0, twist: 0, // spine: forward pitch, bend to his left, twist to his left
    shrugL: 0, shrugR: 0, breath: 0,
    hYaw: 0, hPitch: 0, hRoll: 0, // head: turn to his left, nod down, tilt to his left
  };
}

export function newSkel() {
  return {
    seat: new M4(), root: new M4(), body: new M4(), pelvis: new M4(), chest: new M4(), neck: new M4(), head: new M4(),
    sh: [new V(), new V()], // index 0 = left (side +1), 1 = right (side -1)
    hc: new V(), // the head's centre, world
    chair: new M4(),
  };
}
export const armIndex = (side) => (side > 0 ? 0 : 1);

function rot(m, pitch, yaw, roll) { _e.set(pitch, yaw, -roll, 'YXZ'); return m.makeRotationFromEuler(_e); }

// solve the spine and head chain
export function solveBody(B, seatM, p, k) {
  k.seat.copy(seatM);
  // the chair rocks back on its back legs (they stand 0.2 behind the hips)
  k.root.copy(seatM).multiply(_m.makeTranslation(0, 0, -0.2)).multiply(_m2.makeRotationX(-p.tilt)).multiply(_m.makeTranslation(0, 0, 0.2));
  k.chair.copy(k.root);
  k.body.copy(k.root).multiply(_m.makeTranslation(p.x, p.bounce + p.rise * 0.15, p.z + p.rise * 0.1));
  k.pelvis.copy(k.body).multiply(_m.makeTranslation(0, B.hipY, 0)).multiply(rot(_m2, (p.lean + B.leanRest) * 0.3 + p.rise * 0.1, p.twist * 0.3, p.side * 0.3));
  k.chest.copy(k.pelvis).multiply(_m.makeTranslation(0, B.l1, 0)).multiply(rot(_m2, (p.lean + B.leanRest) * 0.7 + p.breath * 0.012, p.twist * 0.7, p.side * 0.7));
  k.neck.copy(k.chest).multiply(_m.makeTranslation(B.neckBase.x, B.neckBase.y, B.neckBase.z)).multiply(rot(_m2, p.hPitch * 0.35, p.hYaw * 0.3, p.hRoll * 0.3));
  k.head.copy(k.neck).multiply(_m.makeTranslation(0, B.neck, 0)).multiply(rot(_m2, p.hPitch * 0.65, p.hYaw * 0.7, p.hRoll * 0.7));
  k.sh[0].set(B.shW, B.shY + p.shrugL + p.breath * 0.006, B.shZ).applyMatrix4(k.chest);
  k.sh[1].set(-B.shW, B.shY + p.shrugR + p.breath * 0.006, B.shZ).applyMatrix4(k.chest);
  k.hc.copy(B.headC).applyMatrix4(k.head);
  return k;
}

// ------------------------------------------------------------------------------------------------
// collision shapes: is a world point inside an ellipsoid (frame m, centre c, radii r) inflated by `pad`?
// returns the depth (metres, roughly) or 0
const _inv = new M4();
export function ellDepth(m, c, r, p, pad = 0, inv = null) {
  const L = _v4.copy(p).applyMatrix4(inv || _inv.copy(m).invert()).sub(c);
  const ax = r.x + pad, ay = r.y + pad, az = r.z + pad;
  const d = Math.sqrt((L.x / ax) ** 2 + (L.y / ay) ** 2 + (L.z / az) ** 2);
  return d < 1 ? (1 - d) * Math.min(ax, ay, az) : 0;
}
// inverse matrices of a skeleton's collision frames, refreshed once per solve
export function collFrames(k, out = { pelvisI: new M4(), chestI: new M4(), headI: new M4(), rootI: new M4() }) {
  out.pelvisI.copy(k.pelvis).invert(); out.chestI.copy(k.chest).invert(); out.headI.copy(k.head).invert(); out.rootI.copy(k.root).invert();
  return out;
}
// how far a world point at tube radius r is inside the table (the top and the cloth hanging off it):
// the shortest way out, up or sideways (0 when clear)
export function tableDepth(p, r = 0) {
  const rr = Math.hypot(p.x, p.z), Rt = TABLE_R + 0.02;
  if (rr > Rt + r) return 0;
  const up = TABLE_Y + r - p.y;
  if (up <= 0 || p.y < TABLE_Y - CLOTH_DROP - r) return 0;
  return Math.min(up, Rt + r - rr);
}
// how deep a point is in the body (belly, chest, head) of skeleton k (frames cf), padded by r
export function bodyDepth(B, k, cf, p, r = 0, skipHead = false) {
  let d = ellDepth(k.pelvis, B.bellyC, B.bellyR, p, r, cf.pelvisI);
  d = Math.max(d, ellDepth(k.chest, B.chestC, B.chestR, p, r, cf.chestI));
  if (!skipHead) d = Math.max(d, ellDepth(k.head, B.headC, B.headR3, p, r, cf.headI));
  return d;
}

// ------------------------------------------------------------------------------------------------
// an arm. req: { grip (world point the fist/pinch must be at), dir (unit: where the hand points),
// palm (unit hint: where the palm faces), pole (unit hint: where the elbow should stick out),
// raise (bool: the move lifts the arm above the shoulder line) }. st: the arm's memory (elbow dir).
export function newArmState() { return { n: new V(0, -1, 0), has: false, Y: new V(0, 1, 0), Z: new V(0, 0, 1) }; }
export function newArmOut() {
  return { S: new V(), E: new V(), W: new V(), G: new V(), X: new V(), Y: new V(), Z: new V(), hand: new M4(), stretch: 1, bend: 0, miss: 0, n: new V(), roll: 0, viol: 0 };
}

const ELBOW_V = 2.9, ROLL_V = 13, TURN_V = 18, _d0 = new V();                                    // m/s an elbow goes round at most; rad/s a hand turns over at most (round 3: a palm flipped 160 degrees in one frame)
const SWING = 8;                                                      // rad/s, twice a frame (the solve's two passes): the slowest; a longer way round goes faster, so every one takes about 0.2 s
const NC = 28, NCOS = Array.from({ length: 28 }, (_, i) => Math.cos((i / 28) * 2 * PI)), NSIN = Array.from({ length: 28 }, (_, i) => Math.sin((i / 28) * 2 * PI)), _c1 = new V(), _c2 = new V(), _u = new V(), _n = new V(), _E = new V(), _W = new V(), _f = new V(), _d = new V(), _pole = new V(), _in = new V(), _pt = new V(), _best = new V(), _t = new V();

// how deep a point is in one ellipsoid of the body, as ellDepth, on plain numbers (inv: the frame's inverse)
function depthIn(inv, c, r, x, y, z, pad) {
  const e = inv.elements, ax = r.x + pad, ay = r.y + pad, az = r.z + pad;
  const u = (e[0] * x + e[4] * y + e[8] * z + e[12] - c.x) / ax, v = (e[1] * x + e[5] * y + e[9] * z + e[13] - c.y) / ay, w = (e[2] * x + e[6] * y + e[10] * z + e[14] - c.z) / az, q = u * u + v * v + w * w;
  return q < 1 ? (1 - Math.sqrt(q)) * Math.min(ax, ay, az) : 0;
}
function bodyIn(B, cf, x, y, z, pad, skipHead) {
  const d = Math.max(depthIn(cf.pelvisI, B.bellyC, B.bellyR, x, y, z, pad), depthIn(cf.chestI, B.chestC, B.chestR, x, y, z, pad));
  return skipHead ? d : Math.max(d, depthIn(cf.headI, B.headC, B.headR3, x, y, z, pad));
}
function tableIn(x, y, z, r) {
  const up = TABLE_Y + r - y; if (up <= 0 || y < TABLE_Y - CLOTH_DROP - r) return 0;
  const out = TABLE_R + 0.02 + r - Math.sqrt(x * x + z * z); return out < 0 ? 0 : Math.min(up, out);
}
// score of an elbow direction n (lower is better) into EC: its cost, its violations (bad), how deep in the table (td). It is asked about 100 times an arm a
// frame, so it stops as soon as the score can only end over `over` (the best so far): then the cost is Infinity (22 Dec, the code round: a quarter of a frame)
// (round 3, through) what else is in the way of an arm, set by the actor (clear.js) for the arm being solved: { n, cyl: [x, z, r, top] * n } standing things, seg: [ax, ay, az, bx, by, bz, r]
// the neighbours' forearms, who: [{ B, cf }] the neighbours' trunks and heads
export const IN_WAY = { on: null };
// how deep a ball is in somebody: his head, and his trunk as it is sculpted (skin-map.js; a body with no picture: the rig's own shapes)
export const depthHead = (a, x, y, z, pad) => depthIn(a.cf.headI, a.B.headC, a.B.headR3, x, y, z, pad);
export function trunkIn(a, x, y, z, pad, head = true) {
  const M = a.skin, h = head ? depthIn(a.cf.headI, a.B.headC, a.B.headR3, x, y, z, pad) : 0; if (!M) return Math.max(h, bodyIn(a.B, a.cf, x, y, z, pad, true));
  return Math.max(h, skinDepth(M.chest, a.cf.chestI, x, y, z, pad), skinDepth(M.belly, a.cf.pelvisI, x, y, z, pad));
}
export function wayDepth(O, x, y, z, pad) {
  let d = 0; const C = O.cyl;
  for (let i = 0; i < O.nc; i++) { const o = i * 4, up = C[o + 3] + pad - y; if (up <= 0 || y < TABLE_Y - 0.01 - pad) continue; const dx = x - C[o], dz = z - C[o + 1], r = C[o + 2] + pad, q = dx * dx + dz * dz; if (q >= r * r) continue; const e = Math.min(up, r - Math.sqrt(q)); if (e > d) d = e; }
  const S = O.seg;
  for (let i = 0; i < O.ns; i++) { const o = i * 7, ux = S[o + 3] - S[o], uy = S[o + 4] - S[o + 1], uz = S[o + 5] - S[o + 2], px = x - S[o], py = y - S[o + 1], pz = z - S[o + 2]; let t = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const e = S[o + 6] + pad - Math.hypot(px - ux * t, py - uy * t, pz - uz * t); if (e > d) d = e; }
  for (let i = 0; i < O.nw; i++) { const w = O.who[i], e = trunkIn(w, x, y, z, pad); if (e > d) d = e; }
  return d;
}
const EC = new Float64Array(3);                                          // [cost, bad, td] (plain numbers: nothing to throw away a frame)
const KEEP = { on: false, n: new V() };                                    // (round 3: the way it chose last: two ways as good as each other are not swapped every other moment)
function elbowCost(B, cf, S, W, E, n, raise, prevN, has, a, over) {
  let cost = (1 - n.dot(_pole)) * 1.0 + (has ? (1 - n.dot(prevN)) * 0.8 + (KEEP.on ? (1 - n.dot(KEEP.n)) * 5 : 0) : 0), bad = 0; EC[0] = Infinity;
  // inward: the elbow points to the body's midline
  const inw = n.dot(_in);
  if (inw > 0.3) bad += 1 + (inw - 0.3) * 4;
  // up: an elbow pointing up (unless the arm is raised)
  const up = n.y;
  if (!raise && up > 0.35) bad += 1 + (up - 0.35) * 4;
  if (raise && up > 0.92) bad += 1;
  // above the shoulder line
  if (!raise && E.y > S.y + 0.025) bad += 1 + (E.y - S.y) * 20;
  // a wing: the elbow nearly level with the shoulder and out to the side (soft: it only steers the choice)
  if (!raise) cost += Math.max(0, E.y - (S.y - 0.4 * a)) * 9 + Math.max(0, -inw - 0.3) * 1.6 * Math.max(0, 1 + n.y);
  if (cost + bad * 10 >= over) return;
  const sx = S.x, sy = S.y, sz = S.z, ex = E.x, ey = E.y, ez = E.z, wx = W.x - ex, wy = W.y - ey, wz = W.z - ez, ux = ex - sx, uy = ey - sy, uz = ez - sz, r0 = B.armR, r1 = B.armR1;
  // the table: elbow and forearm
  let td = tableIn(ex, ey, ez, r0 * 1.05);
  for (let i = 1; i <= 8; i++) { const t = i / 8, d = tableIn(ex + wx * t, ey + wy * t, ez + wz * t, r1 * 1.15 + 0.003); if (d > td) td = d; }
  for (let i = 1; i <= 3; i++) { const t = i / 4, d = tableIn(sx + ux * t, sy + uy * t, sz + uz * t, r0 * 0.9); if (d > td) td = d; }
  if (td > 0) { bad += 2 + td * 60; if (cost + bad * 10 >= over) return; }
  // the body: elbow, upper arm (outer part), forearm
  let bd = bodyIn(B, cf, ex, ey, ez, r0 * 0.85, false);
  for (let i = 0; i < 3; i++) { const t = i === 0 ? 0.5 : i === 1 ? 0.67 : 0.84, x = sx + ux * t, y = sy + uy * t, z = sz + uz * t, d = Math.max(bodyIn(B, cf, x, y, z, r0 * 0.9, true), depthIn(cf.headI, B.headC, B.headR3, x, y, z, r0 * 0.6)); if (d > bd) bd = d; }
  for (let i = 1; i <= 3; i++) { const t = i / 4, d = bodyIn(B, cf, ex + wx * t, ey + wy * t, ez + wz * t, r1, false); if (d > bd) bd = d; }
  if (bd > 0) bad += 2 + bd * 60;
  const O = IN_WAY.on;
  // the chair's back: an elbow goes past its side or over it, not through it (the arm hung over it is `raise`)
  if (O && O.back && !raise) { const m = O.rootI.elements, zl = m[2] * ex + m[6] * ey + m[10] * ez + m[14], xl = Math.abs(m[0] * ex + m[4] * ey + m[8] * ez + m[12]), yl = m[1] * ex + m[5] * ey + m[9] * ez + m[13], q = Math.min(CHAIR_BACK_Z + 0.03 + r0 - zl, O.back + r0 - xl, 0.95 + r0 - yl); if (q > 0) bad += 1 + q * 45; }
  if (O && O.near) {
    if (cost + bad * 10 >= over) return;
    let od = wayDepth(O, ex, ey, ez, r0 * 0.9);
    for (let i = 1; i <= 2; i++) { const t = 0.4 + 0.25 * i, d = wayDepth(O, sx + ux * t, sy + uy * t, sz + uz * t, r0); if (d > od) od = d; }
    for (let i = 1; i <= 5; i++) { const t = i / 5, d = wayDepth(O, ex + wx * t, ey + wy * t, ez + wz * t, r0 * 0.82 + (r1 - r0 * 0.82) * t + 0.004); if (d > od) od = d; }
    if (od > 0) bad += 0.6 + od * 45;
  }
  EC[0] = cost + bad * 10; EC[1] = bad; EC[2] = td;
}

// (22 Dec, the code round) the elbow goes ROUND the arm line to its best spot, never across it in one frame: turned about the line in about 0.2 s, however far it is,
// by the better way when the best spot is on the other side (over the shoulder, across the belly or through the table's edge is worse), and twice as quick
// while where it is now is no place for an elbow. A jump of half a metre in one frame was what he saw. (_best: in, the best direction; out, this frame's;
// st.swing: on its way round, for the checks)
function elbowAt(ang, S, E, along, off) { _best.copy(_n).applyAxisAngle(_u, ang); E.copy(S).addScaledVector(_u, along).addScaledVector(_best, off); }
function elbowRound(B, cf, S, req, st, E, a, along, off, dt) {
  _n.copy(st.n).addScaledVector(_u, -st.n.dot(_u)); if (_n.lengthSq() < 1e-6) return; _n.normalize();
  let phi = Math.atan2(_t.crossVectors(_n, _best).dot(_u), Math.max(-1, Math.min(1, _n.dot(_best))));
  if (Math.abs(phi) > 1) {
    if (!st.way) {
      const o = phi - Math.sign(phi) * 2 * PI; let here = 0, there = 0;
      for (let i = 1; i <= 3; i++) { elbowAt(phi * i / 4, S, E, along, off); elbowCost(B, cf, S, _W, E, _best, req.raise, st.n, false, a, Infinity); here += EC[1]; elbowAt(o * i / 4, S, E, along, off); elbowCost(B, cf, S, _W, E, _best, req.raise, st.n, false, a, Infinity); there += EC[1]; }
      st.way = there < here - 0.5 ? Math.sign(o) : Math.sign(phi);
    }
    if (Math.sign(phi) !== st.way) phi += st.way * 2 * PI;
  } else st.way = 0;
  const sg = Math.sign(phi), all = Math.abs(phi); st.rate = all > 0.2 ? Math.max(SWING, st.swing ? st.rate || 0 : 0, all / 0.36) : SWING;
  const lim = Math.max(0.002, (st.arc ?? 9) / Math.max(0.03, off)), go = Math.min(all * (1 - Math.exp(-dt * 30)), st.rate * dt, lim);   // (round 3: never more than ELBOW_V, however bad the place it is in: it popped 18 cm in a frame)
  elbowAt(sg * go, S, E, along, off); st.swing = all - go > 0.2;
  elbowCost(B, cf, S, _W, E, _best, req.raise, st.n, false, a, Infinity);
  let gone = go; if (EC[1] > 0) { gone = Math.min(lim, all > 0.2 ? Math.min(all, Math.max(2.2 * SWING, st.rate) * dt) : all); elbowAt(sg * gone, S, E, along, off); }
  st.arc = (st.arc ?? 9) - gone * off;
}

export function solveArm(B, side, k, cf, req, st, out, dt = 1 / 60) {
  const ai = armIndex(side), S = k.sh[ai];
  out.S.copy(S);
  const a0 = B.upper, b0 = B.fore;
  // (round 3: every pass starts from the way he wants his hand to point, and the first one from how it pointed a frame ago: worked on from pass to pass, two answers
  // stood side by side and the hand with its cards snapped from one to the other, 60 degrees in a frame)
  _d0.copy(req.dir).normalize(); if (st.rolled && dt > 0) _d.copy(st.Z); else _d.copy(_d0);
  // medial direction (toward the body's midline), horizontal, from the chest frame
  _in.set(-side, 0, 0).transformDirection(k.chest); _in.y = 0; _in.normalize();
  let a = a0, b = b0, L = 0, lift = 0; st.arc = ELBOW_V * dt;
  for (let iter = 0; iter < 3; iter++) {
    _W.copy(req.grip).addScaledVector(_d, -B.grip); _W.y += lift;
    _u.subVectors(_W, S); L = _u.length(); _u.divideScalar(L || 1);
    const Lmin = Math.abs(a0 - b0) + 0.12;
    const s = Math.min(STRETCH, Math.max(1, L / (a0 + b0)));
    a = a0 * s; b = b0 * s;
    const Lc = Math.min(Math.max(L, Lmin), (a + b) * 0.9999);
    _W.copy(S).addScaledVector(_u, Lc); L = Lc;
    // the elbow circle
    const cosA = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))), sinA = Math.sqrt(1 - cosA * cosA);
    _c1.copy(Math.abs(_u.y) < 0.9 ? UP : _t.set(1, 0, 0)); _c1.addScaledVector(_u, -_c1.dot(_u)).normalize();
    _c2.crossVectors(_u, _c1);
    // the wanted elbow direction, perpendicular to the arm line
    // (an arm that is not raised hangs: the elbow goes down more than out, so a folded arm never stands
    // out sideways level with the shoulder like a wing)
    _pole.copy(req.pole); if (!req.raise) { _pole.normalize(); _pole.y -= 0.85; }
    _pole.addScaledVector(_u, -_pole.dot(_u));
    if (_pole.lengthSq() < 1e-6) _pole.copy(_c1).negate(); _pole.normalize();
    let bestCost = Infinity, bestBad = 0, bestTd = 0; KEEP.on = !!(st.has && st.bestN && IN_WAY.on && IN_WAY.on.near); if (KEEP.on) KEEP.n.copy(st.bestN).addScaledVector(_u, -st.bestN.dot(_u)).normalize();
    if (sinA < 0.04 && st.has) { _best.copy(st.n).addScaledVector(_u, -st.n.dot(_u)).normalize(); bestBad = 0; }
    else {
      // (round 3: the whole circle is asked in the first pass, every fifth frame or as soon as the way it chose is no place for an elbow; else only round that way:
      // a third of the questions, and it does not wander)
      let near = false;
      if (iter > 0 || (dt > 0 && st.has && st.bestN && !(st.bad0 > 0) && (st.tick = (st.tick || 0) + 1) % 5)) {
        _n.copy(st.bestN).addScaledVector(_u, -st.bestN.dot(_u)); if (_n.lengthSq() > 1e-6) { _n.normalize(); _E.copy(S).addScaledVector(_u, a * cosA).addScaledVector(_n, a * sinA); elbowCost(B, cf, S, _W, _E, _n, req.raise, st.n, st.has, a, Infinity); if (iter > 0 || !(EC[1] > 0)) { near = true; bestCost = EC[0]; bestBad = EC[1]; bestTd = EC[2]; _best.copy(_n); } }
      }
      if (!near) for (let i = 0; i < NC; i += dt > 0 ? 1 : 2) {
        _n.copy(_c1).multiplyScalar(NCOS[i]).addScaledVector(_c2, NSIN[i]);
        _E.copy(S).addScaledVector(_u, a * cosA).addScaledVector(_n, a * sinA);
        elbowCost(B, cf, S, _W, _E, _n, req.raise, st.n, st.has, a, bestCost);
        if (EC[0] < bestCost) { bestCost = EC[0]; bestBad = EC[1]; bestTd = EC[2]; _best.copy(_n); }
      }
      // refine around the best
      for (let pass = 0; pass < 2; pass++) {
        const span = (2 * PI / NC) * (pass ? 0.25 : 0.5);
        for (const sgn of [-1, 1]) {
          _n.copy(_best).applyAxisAngle(_u, sgn * span);
          _E.copy(S).addScaledVector(_u, a * cosA).addScaledVector(_n, a * sinA);
          elbowCost(B, cf, S, _W, _E, _n, req.raise, st.n, st.has, a, bestCost);
          if (EC[0] < bestCost) { bestCost = EC[0]; bestBad = EC[1]; bestTd = EC[2]; _best.copy(_n); }
        }
      }
    }
    // no elbow keeps the forearm out of the table: the hand comes up instead (a little short of its spot)
    if (bestTd > 0 && iter < 2 && !(IN_WAY.on && IN_WAY.on.lies)) { lift += bestTd + 0.006; }   // (round 3: with clear.js after it, that lays a resting arm on the cloth: lifted and let go by turns the hand shivered)
    // the elbow eases toward its best spot (a very fast spring: it never snaps, never lags visibly)
    if (!st.bestN) st.bestN = new V(); if (iter === 0) st.bad0 = bestBad;
    st.bestN.copy(_best); KEEP.on = false;
    if (st.has && iter >= 1 && dt > 0) elbowRound(B, cf, S, req, st, out.E, a, a * cosA, a * sinA, dt);
    out.E.copy(S).addScaledVector(_u, a * cosA).addScaledVector(_best, a * sinA);
    out.W.copy(_W);
    out.viol = bestBad;
    // the wrist: the hand continues the forearm, bent at most MAX_WRIST
    _f.subVectors(out.W, out.E).normalize();
    _d.copy(_d0); if (req.relax) _d.lerp(_f, req.relax).normalize();
    const cb = Math.min(1, Math.max(-1, _f.dot(_d))), ang = Math.acos(cb);
    const mw = req.wrist || MAX_WRIST;   // (req.wrist: a hand that has to keep a thing upright bends further, play-acts.js holdLevel)
    if (ang > mw) {
      _t.crossVectors(_f, _d); if (_t.lengthSq() < 1e-8) _t.copy(_c1); _t.normalize();
      _d.copy(_f).applyAxisAngle(_t, mw);
    }
    if (iter >= 1) st.n.copy(_best);
  }
  if (st.rolled && dt > 0) { const an = Math.acos(Math.min(1, Math.max(-1, _d.dot(st.Z)))), m = Math.min(TURN_V * dt, req.relax === 0 ? an : an * (1 - Math.exp(-dt * 34))); if (an > 1e-4) { _t.crossVectors(st.Z, _d); if (_t.lengthSq() < 1e-12) _t.copy(_c1); _d.copy(st.Z).applyAxisAngle(_t.normalize(), m); } }   // (eased too: the wrist's limit and the elbow answer each other, and swung to and fro frame by frame)
  st.Z.copy(_d);
  { // the arm to where that hand's wrist is, the elbow where it was found
    if (st.lift !== undefined && dt > 0 && st.has) { const m = 1.4 * dt; lift = Math.min(st.lift + m, Math.max(st.lift - m, lift)); } st.lift = lift;   // (the arm lifted off the table and let down again, not put there: the hand went 11 cm in a frame)
    _W.copy(req.grip).addScaledVector(_d, -B.grip); _W.y += lift; _u.subVectors(_W, S); L = _u.length(); _u.divideScalar(L || 1); const Lc = Math.min(Math.max(L, Math.abs(a0 - b0) + 0.12), (a0 + b0) * 0.9999); _W.copy(S).addScaledVector(_u, Lc); L = Lc;
    const cosA = Math.min(1, Math.max(-1, (a0 * a0 + L * L - b0 * b0) / (2 * a0 * L))); _t.copy(_best).addScaledVector(_u, -_best.dot(_u)); if (_t.lengthSq() < 1e-8) _t.copy(_c1); _t.normalize(); st.n.copy(_t);
    out.E.copy(S).addScaledVector(_u, a0 * cosA).addScaledVector(_t, a0 * Math.sqrt(1 - cosA * cosA)); out.W.copy(_W);
  }
  st.has = true;
  out.n.copy(st.n);
  out.stretch = L / (a0 + b0);
  _f.subVectors(out.W, out.E).normalize();
  out.bend = Math.acos(Math.min(1, Math.max(-1, _f.dot(_d))));
  // the hand frame: Z = dir, Y = back of the hand (away from the palm), rolled at most 100 deg from thumb-up
  out.Z.copy(_d);
  _t.copy(req.palm).addScaledVector(_d, -req.palm.dot(_d));
  if (_t.lengthSq() < 1e-6) _t.copy(st.Y).negate();
  _t.normalize();
  // neutral palm: facing the midline, in the elbow's bend plane normal
  _v.subVectors(out.E, S).normalize(); _v2.crossVectors(_v, _f);
  if (_v2.lengthSq() > 0.02) {
    _v2.normalize().multiplyScalar(side); // the neutral palm normal (thumb up)
    _v2.addScaledVector(_d, -_v2.dot(_d)).normalize();
    const cr = _v3.crossVectors(_v2, _t).dot(_d), dt2 = _v2.dot(_t);
    let roll = Math.atan2(cr, dt2);
    out.roll = roll;
    const lim = 100 * PI / 180;
    const ex = req.relax === 0; let r2 = ex ? roll : Math.max(-lim, Math.min(lim, roll));   // (ex: a hand that holds a thing just so turns as it must: with a straight arm the elbow's side, which the limit counts from, flips on nothing, and a glass went half round in the hand)
    // from how the palm lay the frame before, at most ROLL_V, and by way of the thumb up, never over the back of the arm
    if (st.rolled && dt > 0) { _v3.copy(st.Y).negate().addScaledVector(_d, st.Y.dot(_d)); if (_v3.lengthSq() > 0.05) { _v3.normalize(); const was = Math.atan2(_v4.crossVectors(_v2, _v3).dot(_d), _v2.dot(_v3)), m = ROLL_V * dt; let dr = r2 - was; if (ex) dr = Math.atan2(Math.sin(dr), Math.cos(dr)); r2 = was + Math.max(-m, Math.min(m, dr)); } }
    if (r2 !== roll) _t.copy(_v2).applyAxisAngle(_d, r2);
  }
  out.Y.copy(_t).negate();
  st.Y.copy(out.Y); st.rolled = true;
  out.X.crossVectors(out.Y, out.Z).normalize();
  out.Y.crossVectors(out.Z, out.X).normalize();
  out.hand.makeBasis(out.X, out.Y, out.Z).setPosition(out.W);
  out.G.copy(out.W).addScaledVector(out.Z, B.grip);
  out.miss = out.G.distanceTo(req.grip);
  return out;
}

// ------------------------------------------------------------------------------------------------
// reach: how far must the body lean (and twist, and half stand) so a hand gets to `target` (world)?
// Returns an effort e in [0, 1.5] and writes the body parts into `add`. Uses solveBody on a scratch.
const _k2 = newSkel(), _p2 = newPose();
export function reachEffort(e, side, add) {
  const l = Math.min(e, 1), r = Math.max(0, e - 1) / 0.5;
  add.lean = 0.52 * l + 0.12 * r; add.twist = -side * 0.34 * l; add.rise = Math.min(1, r); add.side = 0;
  return add;
}
export function planReach(B, seatM, base, side, target, add) {
  const ai = armIndex(side);
  const ok = (e) => {
    Object.assign(_p2, base); reachEffort(e, side, add);
    _p2.lean += add.lean; _p2.twist += add.twist; _p2.rise = Math.max(_p2.rise, add.rise);
    solveBody(B, seatM, _p2, _k2);
    return _k2.sh[ai].distanceTo(target) <= (B.upper + B.fore) * 0.8 + B.grip;
  };
  if (ok(0)) return reachEffort(0, side, add), 0;
  let lo = 0, hi = 1.5;
  if (!ok(hi)) { reachEffort(hi, side, add); return hi; }
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  reachEffort(hi, side, add);
  return hi;
}

// ------------------------------------------------------------------------------------------------
// a fan of n cards, in the fan's own frame: origin at the pivot (top of the fist), +y the cards' long
// axis (up), +z toward the holder's eyes (the faces), +x the holder's RIGHT (right-handed). In the
// holding (left) hand's frame: fan x = hand X, fan y = hand Z, fan z = -hand Y (the palm faces the
// holder). Card i (0 = leftmost as the holder sees it). Up to 12: one arc; 13..24 a wider arc,
// tighter; past 24 a second row behind. Writes { x, y, z, ang } per card: the card centre and its
// in-plane turn about +z (positive = its top leans to the holder's left).
export function fanSlots(n, out) {
  out.length = 0;
  if (n <= 0) return out;
  const rows = n > 24 ? 2 : 1, per = Math.ceil(n / rows);
  let k = 0;
  for (let row = 0; row < rows; row++) {
    const m = row === rows - 1 ? n - per * (rows - 1) : per;
    const step = m <= 1 ? 0 : Math.min(9 * PI / 180, (m <= 12 ? 88 : 116) * PI / 180 / (m - 1));
    const rad = 0.035 + (row ? 0.045 : 0) + Math.max(0, m - 12) * 0.0012; // pivot to card bottom
    for (let i = 0; i < m; i++) {
      const ang = ((m - 1) / 2 - i) * step; // leftmost first: positive angle leans left
      const c = rad + CARD_H / 2;
      // the second row sits behind (away from the holder) and a little higher
      out.push({ x: -Math.sin(ang) * c, y: Math.cos(ang) * c + (row ? 0.03 : 0), z: (row ? -0.014 : 0) + i * 0.0016, ang, row });
      k++;
    }
  }
  return out;
}
